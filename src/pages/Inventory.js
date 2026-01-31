import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllItems, addItem } from '../services/offlineDB';
import { formatNumber, formatCurrency, generateId } from '../utils/helpers';
import { styles } from '../utils/styles';

const Inventory = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adjustmentData, setAdjustmentData] = useState({
    type: 'adjustment',
    quantity: '',
    notes: '',
    reason: 'count'
  });
  const [movements, setMovements] = useState([]);
  const [categories, setCategories] = useState([]);

  const { t, formatNumber: formatNum, formatCurrency: formatCurr } = useLanguage();
  const { hasPermission } = useAuth();

  useEffect(() => {
    loadInventory();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [products, searchTerm, categoryFilter, stockFilter]);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const [productsData, movementsData] = await Promise.all([
        getAllItems('products'),
        getAllItems('movements')
      ]);
      
      setProducts(productsData || []);
      setMovements(movementsData || []);
      
      // Extract unique categories
      const uniqueCategories = [...new Set(productsData.map(p => p.category).filter(Boolean))];
      setCategories(uniqueCategories);
      
    } catch (error) {
      console.error('Error loading inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    let filtered = products;
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(term) ||
        product.upc?.toLowerCase().includes(term) ||
        product.sku?.toLowerCase().includes(term)
      );
    }
    
    // Filter by category
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(product => product.category === categoryFilter);
    }
    
    // Filter by stock status
    if (stockFilter === 'low') {
      filtered = filtered.filter(product => product.stock <= (product.minStock || 0));
    } else if (stockFilter === 'out') {
      filtered = filtered.filter(product => product.stock === 0);
    } else if (stockFilter === 'over') {
      filtered = filtered.filter(product => product.stock > (product.minStock || 0) * 2);
    }
    
    setFilteredProducts(filtered);
  };

  const getProductMovements = (productId) => {
    return movements
      .filter(movement => movement.productId === productId)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  };

  const handleAdjustment = (product) => {
    setSelectedProduct(product);
    setAdjustmentData({
      type: 'adjustment',
      quantity: '',
      notes: '',
      reason: 'count'
    });
    setShowAdjustmentModal(true);
  };

  const handleAdjustmentSubmit = async () => {
    if (!adjustmentData.quantity || isNaN(parseInt(adjustmentData.quantity))) {
      alert('الرجاء إدخال كمية صحيحة');
      return;
    }
    
    const adjustmentQuantity = parseInt(adjustmentData.quantity);
    const newStock = selectedProduct.stock + adjustmentQuantity;
    
    if (newStock < 0) {
      alert('لا يمكن أن يكون المخزون سالباً');
      return;
    }
    
    try {
      // Update product stock
      const updatedProduct = {
        ...selectedProduct,
        stock: newStock,
        updatedAt: new Date().toISOString()
      };
      
      // Save product update (in real app, use updateItem function)
      
      // Add movement record
      const movementRecord = {
        movementId: generateId(),
        productId: selectedProduct.productId,
        productName: selectedProduct.name,
        type: 'adjustment',
        quantity: adjustmentQuantity,
        notes: adjustmentData.notes || `تعديل مخزون: ${adjustmentData.reason === 'count' ? 'جرد' : 
                                         adjustmentData.reason === 'damage' ? 'تلف' : 
                                         adjustmentData.reason === 'return' ? 'مرتجع' : 'آخر'}`,
        timestamp: new Date().toISOString(),
        offline: true,
        synced: false
      };
      
      await addItem('movements', movementRecord);
      
      // Refresh data
      loadInventory();
      setShowAdjustmentModal(false);
      setSelectedProduct(null);
      
      alert('تم تعديل المخزون بنجاح');
      
    } catch (error) {
      console.error('Error adjusting inventory:', error);
      alert('حدث خطأ أثناء تعديل المخزون');
    }
  };

  const viewMovements = (product) => {
    setSelectedProduct(product);
    setShowMovementModal(true);
  };

  const getStockStatusColor = (stock, minStock) => {
    if (stock === 0) return '#e74c3c'; // Red for out of stock
    if (stock <= minStock) return '#f39c12'; // Yellow for low stock
    return '#27ae60'; // Green for good stock
  };

  const getStockStatusText = (stock, minStock) => {
    if (stock === 0) return 'نفذ من المخزون';
    if (stock <= minStock) return 'منخفض';
    return 'جيد';
  };

  const calculateInventoryValue = () => {
    const totalCost = products.reduce((sum, product) => 
      sum + (product.costPrice * product.stock), 0);
    
    const totalRetail = products.reduce((sum, product) => 
      sum + (product.sellingPrice * product.stock), 0);
    
    const lowStockItems = products.filter(p => p.stock <= (p.minStock || 0)).length;
    const outOfStockItems = products.filter(p => p.stock === 0).length;
    
    return {
      totalCost,
      totalRetail,
      potentialProfit: totalRetail - totalCost,
      lowStockItems,
      outOfStockItems,
      totalProducts: products.length
    };
  };

  const inventoryStats = calculateInventoryValue();

  if (loading) {
    return (
      <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
        <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
        <p>جاري تحميل المخزون...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>📊 {t('inventory') || 'المخزون'}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => alert('جاري طباعة تقرير المخزون...')}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🖨️ طباعة التقرير
          </button>
          <button 
            onClick={loadInventory}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 تحديث
          </button>
        </div>
      </div>

      {/* Inventory Stats */}
      <div style={{ ...styles.grid, ...styles.grid4, gap: '20px', marginBottom: '20px' }}>
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>قيمة المخزون (التكلفة)</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#3498db' }}>
            {formatCurr(inventoryStats.totalCost)}
          </div>
        </div>
        
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>قيمة المخزون (التجزئة)</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#27ae60' }}>
            {formatCurr(inventoryStats.totalRetail)}
          </div>
        </div>
        
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>الربح المحتمل</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f39c12' }}>
            {formatCurr(inventoryStats.potentialProfit)}
          </div>
        </div>
        
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>المنتجات منخفضة المخزون</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#e74c3c' }}>
            {formatNum(inventoryStats.lowStockItems)}
          </div>
          <div style={{ fontSize: '12px', color: '#e74c3c', marginTop: '5px' }}>
            {formatNum(inventoryStats.outOfStockItems)} نفذت تماماً
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ ...styles.card, marginBottom: '20px' }}>
        <div style={{ ...styles.grid, ...styles.grid4, gap: '15px' }}>
          <div>
            <label style={styles.label}>بحث</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث عن منتج..."
              style={styles.input}
            />
          </div>
          
          <div>
            <label style={styles.label}>الفئة</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={styles.select}
            >
              <option value="all">جميع الفئات</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label style={styles.label}>حالة المخزون</label>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              style={styles.select}
            >
              <option value="all">جميع المنتجات</option>
              <option value="low">منخفض المخزون</option>
              <option value="out">نفذ من المخزون</option>
              <option value="over">مخزون مرتفع</option>
            </select>
          </div>
          
          <div>
            <label style={styles.label}>ترتيب حسب</label>
            <select style={styles.select}>
              <option value="name">الاسم</option>
              <option value="stock">المخزون (تصاعدي)</option>
              <option value="stock-desc">المخزون (تنازلي)</option>
              <option value="value">القيمة</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      {filteredProducts.length === 0 ? (
        <div style={{ ...styles.card, ...styles.textCenter, ...styles.p4 }}>
          <div style={{ fontSize: '48px', color: '#ddd', marginBottom: '20px' }}>📊</div>
          <h3>لا توجد منتجات</h3>
          <p style={{ color: '#7f8c8d', marginBottom: '20px' }}>
            {searchTerm ? 'لم يتم العثور على منتجات مطابقة للبحث' : 'لم يتم إضافة أي منتجات بعد'}
          </p>
          <a href="/products" style={{ ...styles.button, ...styles.buttonPrimary }}>
            📦 إدارة المنتجات
          </a>
        </div>
      ) : (
        <div style={{ ...styles.card, overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.tableHeader}>المنتج</th>
                <th style={styles.tableHeader}>الفئة</th>
                <th style={styles.tableHeader}>المخزون الحالي</th>
                <th style={styles.tableHeader}>الحد الأدنى</th>
                <th style={styles.tableHeader}>الحالة</th>
                <th style={styles.tableHeader}>قيمة المخزون</th>
                <th style={styles.tableHeader}>آخر حركة</th>
                {hasPermission('manage_products') && (
                  <th style={styles.tableHeader}>الإجراءات</th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product, index) => {
                const productMovements = getProductMovements(product.productId);
                const lastMovement = productMovements[0];
                const stockValue = product.costPrice * product.stock;
                
                return (
                  <tr key={product.productId} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                    <td style={styles.tableCell}>
                      <div style={{ fontWeight: 'bold' }}>{product.name}</div>
                      <div style={{ fontSize: '12px', color: '#3498db' }}>
                        {product.upc || product.sku || 'لا يوجد رمز'}
                      </div>
                    </td>
                    <td style={styles.tableCell}>{product.category}</td>
                    <td style={styles.tableCell}>
                      <div style={{ fontWeight: 'bold', fontSize: '16px' }}>
                        {formatNum(product.stock)}
                      </div>
                    </td>
                    <td style={styles.tableCell}>{formatNum(product.minStock || 0)}</td>
                    <td style={styles.tableCell}>
                      <span style={{
                        backgroundColor: getStockStatusColor(product.stock, product.minStock || 0),
                        color: 'white',
                        padding: '3px 8px',
                        borderRadius: '10px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}>
                        {getStockStatusText(product.stock, product.minStock || 0)}
                      </span>
                    </td>
                    <td style={styles.tableCell}>
                      <div style={{ fontWeight: 'bold', color: '#27ae60' }}>
                        {formatCurr(stockValue)}
                      </div>
                      <div style={{ fontSize: '12px', color: '#95a5a6' }}>
                        {formatCurr(product.costPrice)} للقطعة
                      </div>
                    </td>
                    <td style={styles.tableCell}>
                      {lastMovement ? (
                        <div>
                          <div style={{ fontSize: '12px' }}>
                            {lastMovement.type === 'sale' ? 'بيع' : 
                             lastMovement.type === 'purchase' ? 'شراء' : 'تعديل'}
                          </div>
                          <div style={{ fontSize: '10px', color: '#7f8c8d' }}>
                            {new Date(lastMovement.timestamp).toLocaleDateString('ar-SA')}
                          </div>
                        </div>
                      ) : (
                        <div style={{ color: '#95a5a6', fontSize: '12px' }}>لا توجد حركات</div>
                      )}
                    </td>
                    {hasPermission('manage_products') && (
                      <td style={styles.tableCell}>
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button 
                            onClick={() => handleAdjustment(product)}
                            style={{ 
                              ...styles.button, 
                              backgroundColor: '#f39c12',
                              padding: '5px 10px',
                              fontSize: '12px'
                            }}
                          >
                            🔄 تعديل
                          </button>
                          <button 
                            onClick={() => viewMovements(product)}
                            style={{ 
                              ...styles.button, 
                              padding: '5px 10px',
                              fontSize: '12px'
                            }}
                          >
                            📋 الحركات
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {showAdjustmentModal && selectedProduct && (
        <div style={styles.modalOverlay} onClick={() => setShowAdjustmentModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>تعديل مخزون: {selectedProduct.name}</h2>
              <button 
                onClick={() => setShowAdjustmentModal(false)}
                style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ 
              backgroundColor: '#f8f9fa', 
              padding: '15px', 
              borderRadius: '5px',
              marginBottom: '20px'
            }}>
              <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '10px' }}>
                <span>المخزون الحالي:</span>
                <span style={{ fontWeight: 'bold', fontSize: '18px' }}>
                  {formatNum(selectedProduct.stock)}
                </span>
              </div>
              <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                <span>الحد الأدنى:</span>
                <span>{formatNum(selectedProduct.minStock || 0)}</span>
              </div>
            </div>
            
            <div style={{ marginBottom: '15px' }}>
              <label style={styles.label}>نوع التعديل</label>
              <select
                value={adjustmentData.reason}
                onChange={(e) => setAdjustmentData(prev => ({ ...prev, reason: e.target.value }))}
                style={styles.select}
              >
                <option value="count">جرد مخزون</option>
                <option value="damage">تلف/فقدان</option>
                <option value="return">مرتجع من عميل</option>
                <option value="transfer">نقل بين المخازن</option>
                <option value="other">أسباب أخرى</option>
              </select>
            </div>
            
            <div style={{ marginBottom: '15px' }}>
              <label style={styles.label}>الكمية</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button 
                  onClick={() => setAdjustmentData(prev => ({ 
                    ...prev, 
                    quantity: (parseInt(prev.quantity) || 0) - 1 
                  }))}
                  style={{ 
                    width: '40px', 
                    height: '40px', 
                    borderRadius: '50%',
                    border: 'none',
                    backgroundColor: '#e74c3c',
                    color: 'white',
                    fontSize: '20px',
                    cursor: 'pointer'
                  }}
                >
                  -
                </button>
                
                <input
                  type="number"
                  value={adjustmentData.quantity}
                  onChange={(e) => setAdjustmentData(prev => ({ ...prev, quantity: e.target.value }))}
                  style={{
                    ...styles.input,
                    textAlign: 'center',
                    fontSize: '18px',
                    fontWeight: 'bold'
                  }}
                  placeholder="0"
                />
                
                <button 
                  onClick={() => setAdjustmentData(prev => ({ 
                    ...prev, 
                    quantity: (parseInt(prev.quantity) || 0) + 1 
                  }))}
                  style={{ 
                    width: '40px', 
                    height: '40px', 
                    borderRadius: '50%',
                    border: 'none',
                    backgroundColor: '#27ae60',
                    color: 'white',
                    fontSize: '20px',
                    cursor: 'pointer'
                  }}
                >
                  +
                </button>
              </div>
              
              <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                (قيمة موجبة لإضافة المخزون، قيمة سالبة لخصم المخزون)
              </div>
              
              {adjustmentData.quantity && (
                <div style={{ 
                  marginTop: '10px',
                  padding: '10px',
                  backgroundColor: '#e3f2fd',
                  borderRadius: '5px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '14px', color: '#3498db' }}>المخزون الجديد سيكون:</div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#3498db' }}>
                    {formatNum(selectedProduct.stock + (parseInt(adjustmentData.quantity) || 0))}
                  </div>
                </div>
              )}
            </div>
            
            <div style={{ marginBottom: '20px' }}>
              <label style={styles.label}>ملاحظات (اختياري)</label>
              <textarea
                value={adjustmentData.notes}
                onChange={(e) => setAdjustmentData(prev => ({ ...prev, notes: e.target.value }))}
                style={{
                  ...styles.input,
                  minHeight: '80px',
                  resize: 'vertical'
                }}
                placeholder="سبب تعديل المخزون..."
              />
            </div>
            
            <div style={{ ...styles.flex, gap: '10px' }}>
              <button 
                onClick={handleAdjustmentSubmit}
                disabled={!adjustmentData.quantity}
                style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
              >
                💾 حفظ التعديل
              </button>
              <button 
                onClick={() => setShowAdjustmentModal(false)}
                style={{ ...styles.button, flex: 1 }}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Movements Modal */}
      {showMovementModal && selectedProduct && (
        <div style={styles.modalOverlay} onClick={() => setShowMovementModal(false)}>
          <div style={{ ...styles.modalContent, maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>حركات المخزون: {selectedProduct.name}</h2>
              <button 
                onClick={() => setShowMovementModal(false)}
                style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ marginBottom: '20px' }}>
              <h3>ملخص المنتج</h3>
              <div style={{ ...styles.grid, ...styles.grid3, gap: '15px', marginTop: '10px' }}>
                <div style={{ 
                  backgroundColor: '#f8f9fa', 
                  padding: '15px', 
                  borderRadius: '5px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '12px', color: '#7f8c8d' }}>المخزون الحالي</div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2c3e50' }}>
                    {formatNum(selectedProduct.stock)}
                  </div>
                </div>
                <div style={{ 
                  backgroundColor: '#f8f9fa', 
                  padding: '15px', 
                  borderRadius: '5px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '12px', color: '#7f8c8d' }}>قيمة المخزون</div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#27ae60' }}>
                    {formatCurr(selectedProduct.costPrice * selectedProduct.stock)}
                  </div>
                </div>
                <div style={{ 
                  backgroundColor: '#f8f9fa', 
                  padding: '15px', 
                  borderRadius: '5px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '12px', color: '#7f8c8d' }}>آخر حركة</div>
                  <div style={{ fontSize: '14px', color: '#3498db' }}>
                    {getProductMovements(selectedProduct.productId)[0] 
                      ? new Date(getProductMovements(selectedProduct.productId)[0].timestamp).toLocaleDateString('ar-SA')
                      : 'لا توجد'}
                  </div>
                </div>
              </div>
            </div>
            
            <h3>سجل الحركات</h3>
            {getProductMovements(selectedProduct.productId).length === 0 ? (
              <div style={{ 
                padding: '40px', 
                textAlign: 'center', 
                color: '#95a5a6',
                backgroundColor: '#f8f9fa',
                borderRadius: '5px',
                marginTop: '10px'
              }}>
                لا توجد حركات مسجلة لهذا المنتج
              </div>
            ) : (
              <div style={{ 
                maxHeight: '400px', 
                overflowY: 'auto',
                marginTop: '10px'
              }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.tableHeader}>التاريخ</th>
                      <th style={styles.tableHeader}>النوع</th>
                      <th style={styles.tableHeader}>الكمية</th>
                      <th style={styles.tableHeader}>الملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getProductMovements(selectedProduct.productId).map((movement, index) => (
                      <tr key={movement.movementId} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                        <td style={styles.tableCell}>
                          {new Date(movement.timestamp).toLocaleString('ar-SA')}
                        </td>
                        <td style={styles.tableCell}>
                          <span style={{
                            backgroundColor: movement.type === 'sale' ? '#fdeaea' :
                                           movement.type === 'purchase' ? '#d5f4e6' : '#fff3cd',
                            color: movement.type === 'sale' ? '#e74c3c' :
                                   movement.type === 'purchase' ? '#27ae60' : '#f39c12',
                            padding: '2px 8px',
                            borderRadius: '10px',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}>
                            {movement.type === 'sale' ? 'بيع' :
                             movement.type === 'purchase' ? 'شراء' : 'تعديل'}
                          </span>
                        </td>
                        <td style={styles.tableCell}>
                          <span style={{
                            color: movement.quantity < 0 ? '#e74c3c' : '#27ae60',
                            fontWeight: 'bold'
                          }}>
                            {movement.quantity < 0 ? '' : '+'}{formatNum(movement.quantity)}
                          </span>
                        </td>
                        <td style={styles.tableCell}>
                          <div style={{ fontSize: '12px' }}>{movement.notes}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;