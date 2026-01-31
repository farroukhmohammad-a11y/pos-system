import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllItems, addItem, updateItem, deleteItem } from '../services/offlineDB';
import { formatNumber, formatCurrency, generateId } from '../utils/helpers';
import { styles } from '../utils/styles';

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    totalOwed: '0',
    notes: ''
  });
  const [paymentData, setPaymentData] = useState({
    amount: '',
    method: 'cash',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });
  const [errors, setErrors] = useState({});
  const [supplierPayments, setSupplierPayments] = useState([]);

  const { t, formatNumber: formatNum, formatCurrency: formatCurr } = useLanguage();
  const { hasPermission } = useAuth();

  useEffect(() => {
    loadSuppliers();
  }, []);

  useEffect(() => {
    filterSuppliers();
  }, [suppliers, searchTerm]);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      const suppliersData = await getAllItems('suppliers');
      setSuppliers(suppliersData || []);
    } catch (error) {
      console.error('Error loading suppliers:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSuppliers = () => {
    let filtered = suppliers;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(supplier =>
        supplier.name.toLowerCase().includes(term) ||
        supplier.phone?.toLowerCase().includes(term) ||
        supplier.email?.toLowerCase().includes(term)
      );
    }
    
    setFilteredSuppliers(filtered);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePaymentInputChange = (e) => {
    const { name, value } = e.target;
    setPaymentData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setErrors({ name: 'اسم المورد مطلوب' });
      return;
    }
    
    setErrors({});
    
    const supplierData = {
      supplierId: editingSupplier?.supplierId || generateId(),
      name: formData.name.trim(),
      phone: formData.phone || '',
      email: formData.email || '',
      address: formData.address || '',
      totalOwed: parseFloat(formData.totalOwed) || 0,
      payments: editingSupplier?.payments || [],
      notes: formData.notes || '',
      offline: true,
      synced: false,
      createdAt: editingSupplier?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    try {
      if (editingSupplier) {
        await updateItem('suppliers', editingSupplier.supplierId, supplierData);
      } else {
        await addItem('suppliers', supplierData);
      }
      
      setShowModal(false);
      resetForm();
      loadSuppliers();
      
    } catch (error) {
      console.error('Error saving supplier:', error);
      setErrors({ general: 'حدث خطأ أثناء حفظ المورد' });
    }
  };

  const handleEdit = (supplier) => {
    setEditingSupplier(supplier);
    setFormData({
      name: supplier.name || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || '',
      totalOwed: supplier.totalOwed?.toString() || '0',
      notes: supplier.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (supplierId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المورد؟')) return;
    
    try {
      await deleteItem('suppliers', supplierId);
      loadSuppliers();
    } catch (error) {
      console.error('Error deleting supplier:', error);
      alert('حدث خطأ أثناء حذف المورد');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      address: '',
      totalOwed: '0',
      notes: ''
    });
    setEditingSupplier(null);
    setErrors({});
  };

  const showSupplierPayments = async (supplier) => {
    setSelectedSupplier(supplier);
    
    // Load payments for this supplier
    try {
      const paymentsData = await getAllItems('payments');
      const supplierPayments = paymentsData.filter(payment => 
        payment.type === 'supplier' && payment.targetId === supplier.supplierId
      );
      setSupplierPayments(supplierPayments);
      setShowPaymentModal(true);
    } catch (error) {
      console.error('Error loading payments:', error);
      alert('حدث خطأ أثناء تحميل المدفوعات');
    }
  };

  const handleAddPayment = async () => {
    if (!paymentData.amount || parseFloat(paymentData.amount) <= 0) {
      alert('الرجاء إدخال مبلغ صحيح');
      return;
    }
    
    const paymentAmount = parseFloat(paymentData.amount);
    
    try {
      // Add payment record
      const paymentRecord = {
        paymentId: generateId(),
        type: 'supplier',
        targetId: selectedSupplier.supplierId,
        targetName: selectedSupplier.name,
        amount: paymentAmount,
        method: paymentData.method,
        date: paymentData.date,
        notes: paymentData.notes || `دفعة للمورد ${selectedSupplier.name}`,
        createdAt: new Date().toISOString(),
        offline: true,
        synced: false
      };
      
      await addItem('payments', paymentRecord);
      
      // Update supplier total owed
      const newTotalOwed = (selectedSupplier.totalOwed || 0) - paymentAmount;
      await updateItem('suppliers', selectedSupplier.supplierId, {
        totalOwed: newTotalOwed,
        payments: [...(selectedSupplier.payments || []), {
          date: paymentData.date,
          amount: paymentAmount,
          method: paymentData.method,
          notes: paymentData.notes
        }],
        updatedAt: new Date().toISOString()
      });
      
      // Reset payment form
      setPaymentData({
        amount: '',
        method: 'cash',
        date: new Date().toISOString().split('T')[0],
        notes: ''
      });
      
      // Refresh data
      loadSuppliers();
      showSupplierPayments({...selectedSupplier, totalOwed: newTotalOwed});
      
      alert('تم تسجيل الدفعة بنجاح');
      
    } catch (error) {
      console.error('Error adding payment:', error);
      alert('حدث خطأ أثناء تسجيل الدفعة');
    }
  };

  const supplierCardStyle = {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '15px',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
    border: '1px solid #e9ecef',
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    transition: 'transform 0.2s'
  };

  if (loading) {
    return (
      <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
        <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
        <p>جاري تحميل الموردين...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>🏭 {t('suppliers') || 'الموردين'}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          {hasPermission('manage_suppliers') && (
            <button 
              onClick={() => { resetForm(); setShowModal(true); }}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              ➕ إضافة مورد جديد
            </button>
          )}
          <button 
            onClick={loadSuppliers}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 تحديث
          </button>
        </div>
      </div>

      {/* Search */}
      <div style={{ ...styles.card, marginBottom: '20px' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="🔍 ابحث عن مورد بالاسم، الهاتف، أو البريد الإلكتروني..."
          style={{
            ...styles.input,
            padding: '12px 20px',
            fontSize: '16px'
          }}
        />
      </div>

      {/* Suppliers List */}
      {filteredSuppliers.length === 0 ? (
        <div style={{ ...styles.card, ...styles.textCenter, ...styles.p4 }}>
          <div style={{ fontSize: '48px', color: '#ddd', marginBottom: '20px' }}>🏭</div>
          <h3>لا توجد موردين</h3>
          <p style={{ color: '#7f8c8d', marginBottom: '20px' }}>
            {searchTerm ? 'لم يتم العثور على موردين مطابقين للبحث' : 'لم يتم إضافة أي موردين بعد'}
          </p>
          {hasPermission('manage_suppliers') && (
            <button 
              onClick={() => { resetForm(); setShowModal(true); }}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              ➕ إضافة أول مورد
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {filteredSuppliers.map(supplier => (
            <div key={supplier.supplierId} style={supplierCardStyle}>
              <div style={{
                width: '50px',
                height: '50px',
                backgroundColor: '#3498db',
                color: 'white',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                fontWeight: 'bold'
              }}>
                {supplier.name.charAt(0).toUpperCase()}
              </div>
              
              <div style={{ flex: 1 }}>
                <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter }}>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>{supplier.name}</h3>
                  <div style={{
                    backgroundColor: supplier.totalOwed > 0 ? '#fdeaea' : '#d5f4e6',
                    color: supplier.totalOwed > 0 ? '#e74c3c' : '#27ae60',
                    padding: '3px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}>
                    المبلغ المستحق: {formatCurr(supplier.totalOwed || 0)}
                    {supplier.totalOwed > 0 && ' (مدينون له)'}
                  </div>
                </div>
                
                <div style={{ ...styles.flex, gap: '20px', marginTop: '5px', fontSize: '14px' }}>
                  {supplier.phone && (
                    <div style={{ color: '#3498db' }}>
                      📱 {supplier.phone}
                    </div>
                  )}
                  {supplier.email && (
                    <div style={{ color: '#9b59b6' }}>
                      ✉️ {supplier.email}
                    </div>
                  )}
                  {supplier.address && (
                    <div style={{ color: '#7f8c8d' }}>
                      📍 {supplier.address}
                    </div>
                  )}
                </div>
                
                {supplier.notes && (
                  <div style={{ fontSize: '14px', color: '#95a5a6', marginTop: '5px' }}>
                    ملاحظات: {supplier.notes}
                  </div>
                )}
                
                {supplier.payments && supplier.payments.length > 0 && (
                  <div style={{ fontSize: '12px', color: '#f39c12', marginTop: '5px' }}>
                    آخر دفعة: {supplier.payments[supplier.payments.length - 1].date}
                  </div>
                )}
              </div>
              
              <div style={{ display: 'flex', gap: '10px' }}>
                {hasPermission('manage_suppliers') && (
                  <>
                    <button 
                      onClick={() => handleEdit(supplier)}
                      style={{ ...styles.button, padding: '8px 12px' }}
                    >
                      ✏️ تعديل
                    </button>
                    {supplier.totalOwed > 0 && (
                      <button 
                        onClick={() => {
                          setSelectedSupplier(supplier);
                          setPaymentData({
                            amount: supplier.totalOwed.toString(),
                            method: 'cash',
                            date: new Date().toISOString().split('T')[0],
                            notes: ''
                          });
                          setShowPaymentModal(true);
                        }}
                        style={{ ...styles.button, ...styles.buttonSuccess, padding: '8px 12px' }}
                      >
                        💰 سداد
                      </button>
                    )}
                    <button 
                      onClick={() => showSupplierPayments(supplier)}
                      style={{ ...styles.button, padding: '8px 12px' }}
                    >
                      📋 السجل
                    </button>
                    <button 
                      onClick={() => handleDelete(supplier.supplierId)}
                      style={{ ...styles.button, ...styles.buttonDanger, padding: '8px 12px' }}
                    >
                      🗑️ حذف
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      <div style={{ ...styles.card, marginTop: '20px' }}>
        <div style={{ ...styles.grid, ...styles.grid4, gap: '15px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>إجمالي الموردين</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2c3e50' }}>
              {formatNum(suppliers.length)}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>إجمالي المبالغ المستحقة</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#e74c3c' }}>
              {formatCurr(suppliers.reduce((sum, s) => sum + (s.totalOwed || 0), 0))}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>الموردين المدينين</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f39c12' }}>
              {formatNum(suppliers.filter(s => s.totalOwed > 0).length)}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>آخر تحديث</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#3498db' }}>
              {new Date().toLocaleDateString('ar-SA')}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Supplier Modal */}
      {showModal && (
        <div style={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>{editingSupplier ? 'تعديل بيانات المورد' : 'إضافة مورد جديد'}</h2>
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
                  <label style={styles.label}>اسم المورد *</label>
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
                  <label style={styles.label}>رقم الهاتف</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>البريد الإلكتروني</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>العنوان</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>المبلغ المستحق حالياً</label>
                  <input
                    type="number"
                    name="totalOwed"
                    value={formData.totalOwed}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    style={styles.input}
                  />
                  <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                    (المبلغ الذي تدين به للمورد)
                  </div>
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
                  {editingSupplier ? 'تحديث بيانات المورد' : 'إضافة المورد'}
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

      {/* Payments Modal */}
      {showPaymentModal && selectedSupplier && (
        <div style={styles.modalOverlay} onClick={() => setShowPaymentModal(false)}>
          <div style={{ ...styles.modalContent, maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>دفعات المورد: {selectedSupplier.name}</h2>
              <button 
                onClick={() => setShowPaymentModal(false)}
                style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
              {/* Add Payment Form */}
              <div>
                <h3>إضافة دفعة جديدة</h3>
                <div style={{ marginTop: '15px' }}>
                  <label style={styles.label}>المبلغ *</label>
                  <input
                    type="number"
                    name="amount"
                    value={paymentData.amount}
                    onChange={handlePaymentInputChange}
                    step="0.01"
                    min="0.01"
                    max={selectedSupplier.totalOwed}
                    style={styles.input}
                  />
                </div>
                
                <div style={{ marginTop: '15px' }}>
                  <label style={styles.label}>طريقة الدفع</label>
                  <select
                    name="method"
                    value={paymentData.method}
                    onChange={handlePaymentInputChange}
                    style={styles.select}
                  >
                    <option value="cash">نقدي</option>
                    <option value="bank">تحويل بنكي</option>
                    <option value="check">شيك</option>
                    <option value="other">أخرى</option>
                  </select>
                </div>
                
                <div style={{ marginTop: '15px' }}>
                  <label style={styles.label}>تاريخ الدفعة</label>
                  <input
                    type="date"
                    name="date"
                    value={paymentData.date}
                    onChange={handlePaymentInputChange}
                    style={styles.input}
                  />
                </div>
                
                <div style={{ marginTop: '15px' }}>
                  <label style={styles.label}>ملاحظات</label>
                  <textarea
                    name="notes"
                    value={paymentData.notes}
                    onChange={handlePaymentInputChange}
                    style={{
                      ...styles.input,
                      minHeight: '60px',
                      resize: 'vertical'
                    }}
                  />
                </div>
                
                <button 
                  onClick={handleAddPayment}
                  style={{ ...styles.button, ...styles.buttonPrimary, width: '100%', marginTop: '15px' }}
                  disabled={!paymentData.amount || parseFloat(paymentData.amount) <= 0}
                >
                  💾 تسجيل الدفعة
                </button>
              </div>
              
              {/* Payments History */}
              <div>
                <h3>سجل الدفعات</h3>
                <div style={{ 
                  backgroundColor: '#f8f9fa', 
                  borderRadius: '5px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  marginTop: '15px'
                }}>
                  {supplierPayments.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#95a5a6' }}>
                      لا توجد دفعات مسجلة
                    </div>
                  ) : (
                    supplierPayments.map((payment, index) => (
                      <div 
                        key={payment.paymentId} 
                        style={{ 
                          padding: '10px', 
                          borderBottom: index < supplierPayments.length - 1 ? '1px solid #e9ecef' : 'none',
                          backgroundColor: index % 2 === 0 ? 'white' : '#f8f9fa'
                        }}
                      >
                        <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '5px' }}>
                          <span style={{ fontWeight: 'bold' }}>{formatCurrency(payment.amount)}</span>
                          <span style={{ fontSize: '12px', color: '#7f8c8d' }}>{payment.date}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#3498db' }}>
                          {payment.method === 'cash' ? 'نقدي' : 
                           payment.method === 'bank' ? 'تحويل بنكي' : 
                           payment.method === 'check' ? 'شيك' : 'أخرى'}
                        </div>
                        {payment.notes && (
                          <div style={{ fontSize: '12px', color: '#95a5a6', marginTop: '5px' }}>
                            {payment.notes}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
                
                {/* Supplier Summary */}
                <div style={{ 
                  backgroundColor: '#e3f2fd', 
                  padding: '15px', 
                  borderRadius: '5px',
                  marginTop: '15px'
                }}>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>إجمالي المبلغ المستحق:</span>
                    <span style={{ fontWeight: 'bold', color: '#e74c3c' }}>
                      {formatCurrency(selectedSupplier.totalOwed || 0)}
                    </span>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>عدد الدفعات:</span>
                    <span>{formatNum(supplierPayments.length)}</span>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                    <span>إجمالي المبالغ المدفوعة:</span>
                    <span style={{ fontWeight: 'bold', color: '#27ae60' }}>
                      {formatCurrency(supplierPayments.reduce((sum, p) => sum + p.amount, 0))}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;