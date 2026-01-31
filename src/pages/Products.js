import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllItems, addItem, updateItem, deleteItem } from '../services/offlineDB';
import { profitCalculator } from '../services/profitCalculator';
import { validateProduct } from '../utils/validators';
import { PROFIT_TYPES } from '../utils/constants';
import { formatNumber, formatCurrency, generateId } from '../utils/helpers';
import { styles } from '../utils/styles';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    upc: '',
    sku: '',
    size: '',
    costPrice: '',
    profitType: PROFIT_TYPES.PERCENTAGE,
    profitValue: '30',
    sellingPrice: '',
    stock: '',
    minStock: '5',
    category: '',
    supplierId: '',
    notes: ''
  });
  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState([]);

  const { t, formatNumber: formatNum, formatCurrency: formatCurr } = useLanguage();
  const { hasPermission } = useAuth();

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [products, searchTerm, selectedCategory]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [productsData, suppliersData] = await Promise.all([
        getAllItems('products'),
        getAllItems('suppliers')
      ]);
      
      setProducts(productsData || []);
      setSuppliers(suppliersData || []);
      
      // Extract unique categories
      const uniqueCategories = [...new Set(productsData.map(p => p.category).filter(Boolean))];
      setCategories(uniqueCategories);
      
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    let filtered = products;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(term) ||
        product.upc?.toLowerCase().includes(term) ||
        product.sku?.toLowerCase().includes(term) ||
        product.category?.toLowerCase().includes(term)
      );
    }
    
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => product.category === selectedCategory);
    }
    
    setFilteredProducts(filtered);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Auto-calculate selling price when cost price or profit changes
    if (name === 'costPrice' || name === 'profitType' || name === 'profitValue') {
      if (formData.costPrice && formData.profitValue) {
        const sellingPrice = profitCalculator.calculateSellingPrice(
          parseFloat(formData.costPrice || 0),
          formData.profitType,
          parseFloat(formData.profitValue || 0)
        );
        
        if (!isNaN(sellingPrice)) {
          setFormData(prev => ({
            ...prev,
            sellingPrice: sellingPrice.toFixed(2)
          }));
        }
      }
    }
  };

  const calculateSellingPrice = () => {
    if (!formData.costPrice || !formData.profitValue) return;
    
    const sellingPrice = profitCalculator.calculateSellingPrice(
      parseFloat(formData.costPrice),
      formData.profitType,
      parseFloat(formData.profitValue)
    );
    
    setFormData(prev => ({
      ...prev,
      sellingPrice: sellingPrice.toFixed(2)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationErrors = validateProduct(formData);
    if (validationErrors) {
      setErrors(validationErrors);
      return;
    }
    
    setErrors({});
    
    const productData = {
      productId: editingProduct?.productId || generateId(),
      ...formData,
      costPrice: parseFloat(formData.costPrice),
      profitValue: parseFloat(formData.profitValue),
      sellingPrice: parseFloat(formData.sellingPrice),
      stock: parseInt(formData.stock),
      minStock: parseInt(formData.minStock),
      offline: true,
      synced: false,
      createdAt: editingProduct?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    try {
      if (editingProduct) {
        await updateItem('products', editingProduct.productId, productData);
      } else {
        await addItem('products', productData);
      }
      
      setShowModal(false);
      resetForm();
      loadData();
      
    } catch (error) {
      console.error('Error saving product:', error);
      setErrors({ general: 'حدث خطأ أثناء حفظ المنتج' });
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      upc: product.upc || '',
      sku: product.sku || '',
      size: product.size || '',
      costPrice: product.costPrice?.toString() || '',
      profitType: product.profitType || PROFIT_TYPES.PERCENTAGE,
      profitValue: product.profitValue?.toString() || '30',
      sellingPrice: product.sellingPrice?.toString() || '',
      stock: product.stock?.toString() || '0',
      minStock: product.minStock?.toString() || '5',
      category: product.category || '',
      supplierId: product.supplierId || '',
      notes: product.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (productId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
    
    try {
      await deleteItem('products', productId);
      loadData();
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('حدث خطأ أثناء حذف المنتج');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      upc: '',
      sku: '',
      size: '',
      costPrice: '',
      profitType: PROFIT_TYPES.PERCENTAGE,
      profitValue: '30',
      sellingPrice: '',
      stock: '',
      minStock: '5',
      category: '',
      supplierId: '',
      notes: ''
    });
    setEditingProduct(null);
    setErrors({});
  };

  const getSupplierName = (supplierId) => {
    const supplier = suppliers.find(s => s.supplierId === supplierId);
    return supplier ? supplier.name : 'غير محدد';
  };

  const productCardStyle = {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '15px',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
    border: '1px solid #e9ecef',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    transition: 'transform 0.2s'
  };

  const modalContentStyle = {
    ...styles.modalContent,
    maxWidth: '600px',
    maxHeight: '90vh',
    overflowY: 'auto'
  };

  if (loading) {
    return (
      <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
        <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
        <p>جاري تحميل المنتجات...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>📦 {t('products')}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          {hasPermission('manage_products') && (
            <button 
              onClick={() => { resetForm(); setShowModal(true); }}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              ➕ {t('addNewProduct')}
            </button>
          )}
          <button 
            onClick={loadData}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 تحديث
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ ...styles.card, marginBottom: '20px' }}>
        <div style={{ ...styles.grid, ...styles.grid3, gap: '15px' }}>
          <div>
            <label style={styles.label}>بحث</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالاسم، الباركود، أو الفئة..."
              style={styles.input}
            />
          </div>
          
          <div>
            <label style={styles.label}>الفئة</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={styles.select}
            >
              <option value="all">جميع الفئات</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label style={styles.label}>الحالة</label>
            <select style={styles.select}>
              <option value="all">جميع المنتجات</option>
              <option value="low">منخفض المخزون</option>
              <option value="out">نفذ من المخزون</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div style={{ ...styles.card, ...styles.textCenter, ...styles.p4 }}>
          <div style={{ fontSize: '48px', color: '#ddd', marginBottom: '20px' }}>📦</div>
          <h3>لا توجد منتجات</h3>
          <p style={{ color: '#7f8c8d', marginBottom: '20px' }}>
            {searchTerm ? 'لم يتم العثور على منتجات مطابقة للبحث' : 'لم يتم إضافة أي منتجات بعد'}
          </p>
          {hasPermission('manage_products') && (
            <button 
              onClick={() => { resetForm(); setShowModal(true); }}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              ➕ إضافة أول منتج
            </button>
          )}
        </div>
      ) : (
        <div style={{ ...styles.grid, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {filteredProducts.map(product => (
            <div key={product.productId} style={productCardStyle}>
              <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter }}>
                <h3 style={{ margin: 0, fontSize: '16px' }}>{product.name}</h3>
                <div style={{
                  backgroundColor: product.stock <= (product.minStock || 0) ? '#fdeaea' : '#d5f4e6',
                  color: product.stock <= (product.minStock || 0) ? '#e74c3c' : '#27ae60',
                  padding: '3px 8px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>
                  {formatNum(product.stock)} في المخزون
                </div>
              </div>
              
              <div style={{ fontSize: '14px', color: '#7f8c8d' }}>
                {product.category} • {product.upc || 'لا يوجد باركود'}
              </div>
              
              <div style={{ ...styles.flex, ...styles.justifyBetween, marginTop: '10px' }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#95a5a6' }}>سعر التكلفة</div>
                  <div style={{ color: '#3498db', fontWeight: 'bold' }}>{formatCurr(product.costPrice)}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '12px', color: '#95a5a6' }}>الربح</div>
                  <div style={{ color: '#f39c12', fontWeight: 'bold' }}>
                    {product.profitType === PROFIT_TYPES.FIXED ? formatCurr(product.profitValue) :
                     product.profitType === PROFIT_TYPES.PERCENTAGE ? `${product.profitValue}%` :
                     formatCurr(product.sellingPrice - product.costPrice)}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '12px', color: '#95a5a6' }}>سعر البيع</div>
                  <div style={{ color: '#27ae60', fontWeight: 'bold' }}>{formatCurr(product.sellingPrice)}</div>
                </div>
              </div>
              
              <div style={{ fontSize: '12px', color: '#95a5a6', marginTop: '5px' }}>
                المورد: {getSupplierName(product.supplierId)}
              </div>
              
              {hasPermission('manage_products') && (
                <div style={{ ...styles.flex, gap: '10px', marginTop: '15px' }}>
                  <button 
                    onClick={() => handleEdit(product)}
                    style={{ ...styles.button, flex: 1, padding: '8px' }}
                  >
                    ✏️ تعديل
                  </button>
                  <button 
                    onClick={() => handleDelete(product.productId)}
                    style={{ ...styles.button, ...styles.buttonDanger, flex: 1, padding: '8px' }}
                  >
                    🗑️ حذف
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      <div style={{ ...styles.card, marginTop: '20px' }}>
        <div style={{ ...styles.grid, ...styles.grid4, gap: '15px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>إجمالي المنتجات</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2c3e50' }}>
              {formatNum(products.length)}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>قيمة المخزون</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#27ae60' }}>
              {formatCurr(products.reduce((sum, p) => sum + (p.costPrice * p.stock), 0))}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>منخفض المخزون</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f39c12' }}>
              {formatNum(products.filter(p => p.stock <= (p.minStock || 0)).length)}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>نفذ من المخزون</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#e74c3c' }}>
              {formatNum(products.filter(p => p.stock === 0).length)}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {showModal && (
        <div style={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>{editingProduct ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h2>
              <button 
                onClick={() => { setShowModal(false); resetForm(); }}
                style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
              >
                ✕
              </button>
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

            <form onSubmit={handleSubmit}>
              <div style={{ ...styles.grid, ...styles.grid2, gap: '15px' }}>
                <div>
                  <label style={styles.label}>اسم المنتج *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    style={{
                      ...styles.input,
                      borderColor: errors.name ? '#e74c3c' : '#ddd'
                    }}
                    required
                  />
                  {errors.name && (
                    <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '5px' }}>
                      {errors.name}
                    </div>
                  )}
                </div>

                <div>
                  <label style={styles.label}>باركود (UPC)</label>
                  <input
                    type="text"
                    name="upc"
                    value={formData.upc}
                    onChange={handleInputChange}
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>رقم SKU</label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleInputChange}
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>الحجم/الوزن</label>
                  <input
                    type="text"
                    name="size"
                    value={formData.size}
                    onChange={handleInputChange}
                    style={styles.input}
                    placeholder="مثال: 500g, 1L"
                  />
                </div>

                <div>
                  <label style={styles.label}>سعر التكلفة *</label>
                  <input
                    type="number"
                    name="costPrice"
                    value={formData.costPrice}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    style={{
                      ...styles.input,
                      borderColor: errors.costPrice ? '#e74c3c' : '#ddd'
                    }}
                    required
                  />
                  {errors.costPrice && (
                    <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '5px' }}>
                      {errors.costPrice}
                    </div>
                  )}
                </div>

                <div>
                  <label style={styles.label}>نوع الربح</label>
                  <select
                    name="profitType"
                    value={formData.profitType}
                    onChange={handleInputChange}
                    style={styles.select}
                  >
                    <option value={PROFIT_TYPES.PERCENTAGE}>نسبة مئوية</option>
                    <option value={PROFIT_TYPES.FIXED}>مبلغ ثابت</option>
                    <option value={PROFIT_TYPES.SPECIFIC}>سعر بيع محدد</option>
                  </select>
                </div>

                <div>
                  <label style={styles.label}>
                    {formData.profitType === PROFIT_TYPES.PERCENTAGE ? 'نسبة الربح % *' :
                     formData.profitType === PROFIT_TYPES.FIXED ? 'مبلغ الربح *' :
                     'سعر البيع المحدد *'}
                  </label>
                  <input
                    type="number"
                    name="profitValue"
                    value={formData.profitValue}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    style={{
                      ...styles.input,
                      borderColor: errors.profitValue ? '#e74c3c' : '#ddd'
                    }}
                    required
                  />
                  {errors.profitValue && (
                    <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '5px' }}>
                      {errors.profitValue}
                    </div>
                  )}
                </div>

                <div>
                  <label style={styles.label}>سعر البيع</label>
                  <input
                    type="number"
                    name="sellingPrice"
                    value={formData.sellingPrice}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    style={styles.input}
                    readOnly
                  />
                  <button
                    type="button"
                    onClick={calculateSellingPrice}
                    style={{ 
                      ...styles.button, 
                      marginTop: '5px',
                      padding: '5px 10px',
                      fontSize: '12px'
                    }}
                  >
                    احتساب السعر
                  </button>
                </div>

                <div>
                  <label style={styles.label}>المخزون الحالي</label>
                  <input
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleInputChange}
                    min="0"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>الحد الأدنى للمخزون</label>
                  <input
                    type="number"
                    name="minStock"
                    value={formData.minStock}
                    onChange={handleInputChange}
                    min="0"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>الفئة *</label>
                  <input
                    type="text"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    list="categories"
                    style={{
                      ...styles.input,
                      borderColor: errors.category ? '#e74c3c' : '#ddd'
                    }}
                    required
                  />
                  <datalist id="categories">
                    {categories.map(category => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                  {errors.category && (
                    <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '5px' }}>
                      {errors.category}
                    </div>
                  )}
                </div>

                <div>
                  <label style={styles.label}>المورد</label>
                  <select
                    name="supplierId"
                    value={formData.supplierId}
                    onChange={handleInputChange}
                    style={styles.select}
                  >
                    <option value="">اختر مورد</option>
                    {suppliers.map(supplier => (
                      <option key={supplier.supplierId} value={supplier.supplierId}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: '15px' }}>
                <label style={styles.label}>ملاحظات</label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  style={{
                    ...styles.input,
                    minHeight: '80px',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ ...styles.flex, gap: '10px', marginTop: '20px' }}>
                <button 
                  type="submit"
                  style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
                >
                  {editingProduct ? 'تحديث المنتج' : 'إضافة المنتج'}
                </button>
                <button 
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  style={{ ...styles.button, flex: 1 }}
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;