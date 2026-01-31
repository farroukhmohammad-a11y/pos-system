import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllItems, addItem, updateItem } from '../services/offlineDB';
import { generateId, formatNumber, generateReceiptNumber } from '../utils/helpers';
import { validateSale } from '../utils/validators';
import { PAYMENT_METHODS, SALE_STATUS } from '../utils/constants';
import ReceiptPrinter from '../components/ReceiptPrinter';
import { styles } from '../utils/styles';

const POS = () => {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS.CASH);
  const [paidAmount, setPaidAmount] = useState('');
  const [discount, setDiscount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showReceipt, setShowReceipt] = useState(false);
  const [completedSale, setCompletedSale] = useState(null);
  const [activeTab, setActiveTab] = useState('products');
  
  const { t, formatCurrency } = useLanguage();
  const { userData } = useAuth();
  const searchInputRef = useRef();

  // Load products and customers
  useEffect(() => {
    loadProducts();
    loadCustomers();
    
    // Focus search input
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  const loadProducts = async () => {
    try {
      const productsData = await getAllItems('products');
      setProducts(productsData || []);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const loadCustomers = async () => {
    try {
      const customersData = await getAllItems('customers');
      setCustomers(customersData || []);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  // Add product to cart
  const addToCart = (product) => {
    if (product.stock <= 0) {
      alert('لا يوجد مخزون كافي');
      return;
    }

    const existingItem = cart.find(item => item.productId === product.productId);
    
    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        alert('لا يوجد مخزون كافي');
        return;
      }
      setCart(cart.map(item =>
        item.productId === product.productId
          ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
          : item
      ));
    } else {
      setCart([
        ...cart,
        {
          productId: product.productId,
          name: product.name,
          price: product.sellingPrice,
          costPrice: product.costPrice,
          quantity: 1,
          total: product.sellingPrice,
          stock: product.stock,
          category: product.category
        }
      ]);
    }

    // Clear search
    setSearchTerm('');
    searchInputRef.current.focus();
  };

  // Update cart item quantity
  const updateCartItem = (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }

    const product = products.find(p => p.productId === productId);
    if (product && newQuantity > product.stock) {
      alert('لا يوجد مخزون كافي');
      return;
    }

    setCart(cart.map(item =>
      item.productId === productId
        ? { ...item, quantity: newQuantity, total: newQuantity * item.price }
        : item
    ));
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  // Calculate totals
  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const discountAmount = (subtotal * discount) / 100;
  const total = subtotal - discountAmount;
  const remaining = paymentMethod === PAYMENT_METHODS.CREDIT ? total : Math.max(0, total - (parseFloat(paidAmount) || 0));
  const change = paymentMethod === PAYMENT_METHODS.CREDIT ? 0 : Math.max(0, (parseFloat(paidAmount) || 0) - total);

  // Filter products by search term
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.upc?.includes(searchTerm) ||
    product.sku?.includes(searchTerm)
  );

  // Filter customers by search term
  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone?.includes(searchTerm)
  );

  // Complete sale
  const completeSale = async () => {
    const saleData = {
      saleId: generateId(),
      saleNumber: generateReceiptNumber(),
      customerId: selectedCustomer?.customerId || null,
      customerName: selectedCustomer?.name || 'زائر',
      items: cart,
      subtotal,
      discount: discountAmount,
      total,
      paid: parseFloat(paidAmount) || 0,
      remaining,
      paymentMethod,
      status: remaining > 0 ? SALE_STATUS.CREDIT : SALE_STATUS.PAID,
      cashierId: userData?.userId,
      cashierName: userData?.name,
      loyaltyEarned: selectedCustomer ? Math.floor(total) : 0,
      offline: true,
      synced: false,
      createdAt: new Date().toISOString()
    };

    // Validate
    const validationErrors = validateSale(saleData);
    if (validationErrors) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      // Update customer balance if credit
      if (selectedCustomer && remaining > 0) {
        await updateItem('customers', selectedCustomer.customerId, {
          balance: (selectedCustomer.balance || 0) - remaining,
          totalSpent: (selectedCustomer.totalSpent || 0) + total,
          loyaltyPoints: (selectedCustomer.loyaltyPoints || 0) + saleData.loyaltyEarned
        });
      } else if (selectedCustomer) {
        // Update customer stats even if paid
        await updateItem('customers', selectedCustomer.customerId, {
          totalSpent: (selectedCustomer.totalSpent || 0) + total,
          loyaltyPoints: (selectedCustomer.loyaltyPoints || 0) + saleData.loyaltyEarned
        });
      }

      // Update product stock
      for (const item of cart) {
        const product = products.find(p => p.productId === item.productId);
        if (product) {
          await updateItem('products', product.productId, {
            stock: product.stock - item.quantity
          });
        }
      }

      // Add sale record
      await addItem('sales', saleData);

      // Add movement records
      for (const item of cart) {
        await addItem('movements', {
          movementId: generateId(),
          productId: item.productId,
          productName: item.name,
          type: 'sale',
          quantity: -item.quantity, // Negative for sales
          notes: `بيع: ${saleData.saleNumber}`,
          timestamp: new Date().toISOString()
        });
      }

      // Show receipt
      setCompletedSale(saleData);
      setShowReceipt(true);

      // Reset form
      resetCart();

    } catch (error) {
      console.error('Error completing sale:', error);
      setErrors({ general: 'حدث خطأ أثناء إتمام البيع' });
    } finally {
      setLoading(false);
    }
  };

  // Reset cart
  const resetCart = () => {
    setCart([]);
    setSelectedCustomer(null);
    setPaymentMethod(PAYMENT_METHODS.CASH);
    setPaidAmount('');
    setDiscount(0);
    setSearchTerm('');
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  // Quick add amount buttons
  const quickAmounts = [100, 200, 500, 1000, 2000];

  const posContainerStyle = {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '20px',
    height: 'calc(100vh - 200px)'
  };

  const productsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
    gap: '15px',
    overflowY: 'auto',
    padding: '10px',
    backgroundColor: '#f8f9fa',
    borderRadius: '10px',
    maxHeight: '60vh'
  };

  const productCardStyle = {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '15px',
    textAlign: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
    transition: 'transform 0.2s, box-shadow 0.2s',
    border: '1px solid #e9ecef',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  };

  const cartStyle = {
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
    maxHeight: '70vh',
    overflow: 'hidden'
  };

  const cartItemsStyle = {
    flex: 1,
    overflowY: 'auto',
    paddingRight: '10px'
  };

  const cartItemStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px',
    borderBottom: '1px solid #eee',
    backgroundColor: '#f8f9fa',
    borderRadius: '5px',
    marginBottom: '5px'
  };

  const quantityControlsStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  };

  const quantityButtonStyle = {
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    border: 'none',
    backgroundColor: '#3498db',
    color: 'white',
    cursor: 'pointer',
    fontSize: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  };

  const tabsStyle = {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    borderBottom: '1px solid #ddd',
    paddingBottom: '10px'
  };

  const tabStyle = (isActive) => ({
    padding: '8px 16px',
    backgroundColor: isActive ? '#3498db' : 'transparent',
    color: isActive ? 'white' : '#333',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: isActive ? 'bold' : 'normal'
  });

  return (
    <div>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>💰 {t('pos')}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={resetCart}
            style={{ ...styles.button, ...styles.buttonWarning }}
            disabled={cart.length === 0}
          >
            🔄 بدء بيع جديد
          </button>
          <button 
            onClick={() => window.print()}
            style={styles.button}
          >
            🖨️ طباعة الشاشة
          </button>
        </div>
      </div>

      {errors.general && (
        <div style={{
          backgroundColor: '#fdeaea',
          color: '#e74c3c',
          padding: '10px',
          borderRadius: '5px',
          marginBottom: '15px',
          border: '1px solid #f5c6cb'
        }}>
          {errors.general}
        </div>
      )}

      <div style={posContainerStyle}>
        {/* Left Panel - Products & Search */}
        <div>
          <div style={tabsStyle}>
            <button 
              style={tabStyle(activeTab === 'products')}
              onClick={() => setActiveTab('products')}
            >
              المنتجات ({products.length})
            </button>
            <button 
              style={tabStyle(activeTab === 'customers')}
              onClick={() => setActiveTab('customers')}
            >
              العملاء ({customers.length})
            </button>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={activeTab === 'products' ? '🔍 ابحث عن منتج بالاسم أو الباركود' : '🔍 ابحث عن عميل بالاسم أو الهاتف'}
              style={{
                ...styles.input,
                padding: '12px 20px',
                fontSize: '16px'
              }}
            />
          </div>

          {activeTab === 'products' ? (
            <div style={productsGridStyle}>
              {filteredProducts.map(product => (
                <div
                  key={product.productId}
                  style={productCardStyle}
                  onClick={() => addToCart(product)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 5px 15px rgba(0,0,0,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 5px rgba(0,0,0,0.1)';
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#7f8c8d' }}>
                    {product.category}
                  </div>
                  <div style={{ fontWeight: 'bold', fontSize: '14px' }}>
                    {product.name}
                  </div>
                  <div style={{ color: '#27ae60', fontWeight: 'bold' }}>
                    {formatCurrency(product.sellingPrice)}
                  </div>
                  <div style={{ fontSize: '12px', color: product.stock <= (product.minStock || 0) ? '#e74c3c' : '#3498db' }}>
                    المخزون: {formatNumber(product.stock)}
                  </div>
                  {product.upc && (
                    <div style={{ fontSize: '10px', color: '#95a5a6' }}>
                      {product.upc}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={productsGridStyle}>
              <div
                style={{
                  ...productCardStyle,
                  backgroundColor: '#f8f9fa',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onClick={() => setSelectedCustomer(null)}
              >
                <div style={{ fontSize: '48px' }}>👤</div>
                <div style={{ fontWeight: 'bold' }}>زائر</div>
              </div>
              
              {filteredCustomers.map(customer => (
                <div
                  key={customer.customerId}
                  style={{
                    ...productCardStyle,
                    backgroundColor: selectedCustomer?.customerId === customer.customerId ? '#e3f2fd' : 'white',
                    border: selectedCustomer?.customerId === customer.customerId ? '2px solid #3498db' : '1px solid #e9ecef'
                  }}
                  onClick={() => setSelectedCustomer(customer)}
                >
                  <div style={{ fontWeight: 'bold', fontSize: '14px' }}>
                    {customer.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#3498db' }}>
                    {customer.phone}
                  </div>
                  <div style={{ fontSize: '12px', color: customer.balance < 0 ? '#e74c3c' : '#27ae60' }}>
                    الرصيد: {formatCurrency(Math.abs(customer.balance))}
                    {customer.balance < 0 ? ' (مدين)' : ''}
                  </div>
                  <div style={{ fontSize: '12px', color: '#f39c12' }}>
                    نقاط الولاء: {formatNumber(customer.loyaltyPoints || 0)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Panel - Cart & Payment */}
        <div style={cartStyle}>
          <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter }}>
            <h2 style={{ margin: 0 }}>🛒 السلة</h2>
            <div style={{ fontSize: '14px', color: '#3498db' }}>
              {cart.length} منتج
            </div>
          </div>

          {/* Selected Customer */}
          <div style={{
            backgroundColor: '#e3f2fd',
            padding: '10px',
            borderRadius: '5px',
            fontSize: '14px'
          }}>
            العميل: <strong>{selectedCustomer?.name || 'زائر'}</strong>
            {selectedCustomer?.phone && ` - ${selectedCustomer.phone}`}
            {selectedCustomer && (
              <button
                onClick={() => setSelectedCustomer(null)}
                style={{
                  marginRight: '10px',
                  background: 'none',
                  border: 'none',
                  color: '#e74c3c',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Cart Items */}
          <div style={cartItemsStyle}>
            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#95a5a6', padding: '40px 0' }}>
                🛒 السلة فارغة
                <div style={{ marginTop: '10px', fontSize: '14px' }}>
                  ابدأ بإضافة منتجات من القائمة
                </div>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.productId} style={cartItemStyle}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: '14px' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#3498db' }}>
                      {formatCurrency(item.price)} × {formatNumber(item.quantity)}
                    </div>
                  </div>
                  
                  <div style={quantityControlsStyle}>
                    <button
                      onClick={() => updateCartItem(item.productId, item.quantity - 1)}
                      style={quantityButtonStyle}
                    >
                      -
                    </button>
                    <span style={{ minWidth: '30px', textAlign: 'center' }}>
                      {formatNumber(item.quantity)}
                    </span>
                    <button
                      onClick={() => updateCartItem(item.productId, item.quantity + 1)}
                      style={quantityButtonStyle}
                      disabled={item.quantity >= item.stock}
                    >
                      +
                    </button>
                  </div>
                  
                  <div style={{ marginLeft: '15px', fontWeight: 'bold', minWidth: '80px', textAlign: 'left' }}>
                    {formatCurrency(item.total)}
                  </div>
                  
                  <button
                    onClick={() => removeFromCart(item.productId)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#e74c3c',
                      cursor: 'pointer',
                      fontSize: '18px',
                      marginLeft: '10px'
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Totals */}
          <div style={{ borderTop: '2px solid #eee', paddingTop: '15px' }}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '5px' }}>
              <span>المجموع الفرعي:</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            
            <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '10px' }}>
              <div style={{ ...styles.flex, ...styles.alignCenter, gap: '10px' }}>
                <span>الخصم:</span>
                <input
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                  style={{
                    width: '60px',
                    padding: '5px',
                    border: '1px solid #ddd',
                    borderRadius: '3px',
                    textAlign: 'center'
                  }}
                  min="0"
                  max="100"
                />
                <span>%</span>
              </div>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
            
            <div style={{ 
              ...styles.flex, 
              ...styles.justifyBetween, 
              marginBottom: '15px',
              paddingTop: '10px',
              borderTop: '1px solid #eee',
              fontWeight: 'bold',
              fontSize: '18px'
            }}>
              <span>الإجمالي:</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          {/* Payment Method */}
          <div style={{ marginBottom: '15px' }}>
            <label style={styles.label}>طريقة الدفع:</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              style={styles.select}
            >
              {Object.values(PAYMENT_METHODS).map(method => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          {/* Paid Amount */}
          <div style={{ marginBottom: '15px' }}>
            <label style={styles.label}>المبلغ المدفوع:</label>
            <input
              type="number"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              style={{
                ...styles.input,
                fontSize: '18px',
                fontWeight: 'bold',
                textAlign: 'center'
              }}
              disabled={paymentMethod === PAYMENT_METHODS.CREDIT}
              min="0"
              step="0.01"
            />
            
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
              {quickAmounts.map(amount => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setPaidAmount(amount.toString())}
                  style={{
                    padding: '8px 12px',
                    border: '1px solid #3498db',
                    backgroundColor: 'white',
                    color: '#3498db',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                  disabled={paymentMethod === PAYMENT_METHODS.CREDIT}
                >
                  {formatCurrency(amount)}
                </button>
              ))}
            </div>
          </div>

          {/* Change/Remaining */}
          {paymentMethod !== PAYMENT_METHODS.CREDIT && (
            <div style={{
              backgroundColor: '#e3f2fd',
              padding: '10px',
              borderRadius: '5px',
              marginBottom: '15px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '14px', color: '#3498db' }}>
                {change > 0 ? 'الباقي للعميل:' : 'المبلغ المطلوب:'}
              </div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: change > 0 ? '#27ae60' : '#e74c3c' }}>
                {formatCurrency(Math.abs(change > 0 ? change : total - (parseFloat(paidAmount) || 0)))}
              </div>
            </div>
          )}

          {paymentMethod === PAYMENT_METHODS.CREDIT && remaining > 0 && (
            <div style={{
              backgroundColor: '#fff3cd',
              padding: '10px',
              borderRadius: '5px',
              marginBottom: '15px',
              textAlign: 'center',
              border: '1px solid #ffeaa7'
            }}>
              <div style={{ fontSize: '14px', color: '#f39c12' }}>
                المبلغ المتبقي:
              </div>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#f39c12' }}>
                {formatCurrency(remaining)}
              </div>
            </div>
          )}

          {/* Complete Sale Button */}
          <button
            onClick={completeSale}
            disabled={cart.length === 0 || loading}
            style={{
              ...styles.button,
              ...styles.buttonPrimary,
              width: '100%',
              padding: '15px',
              fontSize: '16px',
              fontWeight: 'bold',
              opacity: cart.length === 0 || loading ? 0.7 : 1,
              cursor: cart.length === 0 || loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? (
              <>
                <div style={{ ...styles.spinner, display: 'inline-block', marginRight: '10px' }}></div>
                جاري المعالجة...
              </>
            ) : (
              `إتمام البيع (${formatCurrency(total)})`
            )}
          </button>
        </div>
      </div>

      {/* Receipt Printer Modal */}
      {showReceipt && completedSale && (
        <ReceiptPrinter
          sale={completedSale}
          storeSettings={{}}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
};

export default POS;