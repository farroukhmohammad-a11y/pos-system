import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllItems, addItem, updateItem } from '../services/offlineDB';
import { validateCustomer } from '../utils/validators';
import { formatNumber, formatCurrency, generateId } from '../utils/helpers';
import { styles } from '../utils/styles';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    balance: '0',
    totalSpent: '0',
    loyaltyPoints: '0',
    pointsPerDollar: '1',
    notes: ''
  });
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState('all');

  const { t, formatNumber: formatNum, formatCurrency: formatCurr } = useLanguage();
  const { hasPermission } = useAuth();

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    filterCustomers();
  }, [customers, searchTerm, activeTab]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const customersData = await getAllItems('customers');
      setCustomers(customersData || []);
    } catch (error) {
      console.error('Error loading customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCustomers = () => {
    let filtered = customers;
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(customer =>
        customer.name.toLowerCase().includes(term) ||
        customer.phone?.toLowerCase().includes(term) ||
        customer.email?.toLowerCase().includes(term)
      );
    }
    
    if (activeTab === 'debtors') {
      filtered = filtered.filter(customer => customer.balance < 0);
    } else if (activeTab === 'loyal') {
      filtered = filtered.filter(customer => (customer.loyaltyPoints || 0) > 100);
    }
    
    setFilteredCustomers(filtered);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationErrors = validateCustomer(formData);
    if (validationErrors) {
      setErrors(validationErrors);
      return;
    }
    
    setErrors({});
    
    const customerData = {
      customerId: editingCustomer?.customerId || generateId(),
      name: formData.name,
      phone: formData.phone || '',
      email: formData.email || '',
      address: formData.address || '',
      balance: parseFloat(formData.balance),
      totalSpent: parseFloat(formData.totalSpent),
      loyaltyPoints: parseInt(formData.loyaltyPoints),
      pointsPerDollar: parseFloat(formData.pointsPerDollar),
      notes: formData.notes || '',
      offline: true,
      synced: false,
      createdAt: editingCustomer?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    try {
      if (editingCustomer) {
        await updateItem('customers', editingCustomer.customerId, customerData);
      } else {
        await addItem('customers', customerData);
      }
      
      setShowModal(false);
      resetForm();
      loadCustomers();
      
    } catch (error) {
      console.error('Error saving customer:', error);
      setErrors({ general: 'حدث خطأ أثناء حفظ العميل' });
    }
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
      balance: customer.balance?.toString() || '0',
      totalSpent: customer.totalSpent?.toString() || '0',
      loyaltyPoints: customer.loyaltyPoints?.toString() || '0',
      pointsPerDollar: customer.pointsPerDollar?.toString() || '1',
      notes: customer.notes || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      address: '',
      balance: '0',
      totalSpent: '0',
      loyaltyPoints: '0',
      pointsPerDollar: '1',
      notes: ''
    });
    setEditingCustomer(null);
    setErrors({});
  };

  const addPayment = async (customer, amount) => {
    const paymentAmount = parseFloat(amount);
    if (!paymentAmount || paymentAmount <= 0) return;
    
    if (!window.confirm(`هل تريد إضافة دفعة بقيمة ${formatCurrency(paymentAmount)} للعميل ${customer.name}؟`)) return;
    
    try {
      const newBalance = (customer.balance || 0) + paymentAmount;
      await updateItem('customers', customer.customerId, {
        balance: newBalance,
        updatedAt: new Date().toISOString()
      });
      
      // Add payment record
      await addItem('payments', {
        paymentId: generateId(),
        type: 'customer',
        targetId: customer.customerId,
        targetName: customer.name,
        amount: paymentAmount,
        method: 'cash',
        date: new Date().toISOString().split('T')[0],
        notes: 'دفعة سداد',
        createdAt: new Date().toISOString(),
        offline: true,
        synced: false
      });
      
      loadCustomers();
      alert('تم تسجيل الدفعة بنجاح');
      
    } catch (error) {
      console.error('Error adding payment:', error);
      alert('حدث خطأ أثناء تسجيل الدفعة');
    }
  };

  const customerCardStyle = {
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

  if (loading) {
    return (
      <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
        <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
        <p>جاري تحميل العملاء...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>👥 {t('customers')}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          {hasPermission('manage_customers') && (
            <button 
              onClick={() => { resetForm(); setShowModal(true); }}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              ➕ {t('addCustomer')}
            </button>
          )}
          <button 
            onClick={loadCustomers}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 تحديث
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={tabsStyle}>
        <button 
          style={tabStyle(activeTab === 'all')}
          onClick={() => setActiveTab('all')}
        >
          جميع العملاء ({customers.length})
        </button>
        <button 
          style={tabStyle(activeTab === 'debtors')}
          onClick={() => setActiveTab('debtors')}
        >
          العملاء المدينون ({customers.filter(c => c.balance < 0).length})
        </button>
        <button 
          style={tabStyle(activeTab === 'loyal')}
          onClick={() => setActiveTab('loyal')}
        >
          العملاء المميزون ({customers.filter(c => (c.loyaltyPoints || 0) > 100).length})
        </button>
      </div>

      {/* Search */}
      <div style={{ ...styles.card, marginBottom: '20px' }}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="🔍 ابحث عن عميل بالاسم، الهاتف، أو البريد الإلكتروني..."
          style={{
            ...styles.input,
            padding: '12px 20px',
            fontSize: '16px'
          }}
        />
      </div>

      {/* Customers List */}
      {filteredCustomers.length === 0 ? (
        <div style={{ ...styles.card, ...styles.textCenter, ...styles.p4 }}>
          <div style={{ fontSize: '48px', color: '#ddd', marginBottom: '20px' }}>👥</div>
          <h3>لا توجد عملاء</h3>
          <p style={{ color: '#7f8c8d', marginBottom: '20px' }}>
            {searchTerm ? 'لم يتم العثور على عملاء مطابقين للبحث' : 'لم يتم إضافة أي عملاء بعد'}
          </p>
          {hasPermission('manage_customers') && (
            <button 
              onClick={() => { resetForm(); setShowModal(true); }}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              ➕ إضافة أول عميل
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {filteredCustomers.map(customer => (
            <div key={customer.customerId} style={customerCardStyle}>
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
                {customer.name.charAt(0).toUpperCase()}
              </div>
              
              <div style={{ flex: 1 }}>
                <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter }}>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>{customer.name}</h3>
                  <div style={{
                    backgroundColor: customer.balance < 0 ? '#fdeaea' : '#d5f4e6',
                    color: customer.balance < 0 ? '#e74c3c' : '#27ae60',
                    padding: '3px 8px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}>
                    الرصيد: {formatCurr(Math.abs(customer.balance || 0))}
                    {customer.balance < 0 ? ' (مدين)' : ' (دائن)'}
                  </div>
                </div>
                
                <div style={{ ...styles.flex, gap: '20px', marginTop: '5px', fontSize: '14px' }}>
                  {customer.phone && (
                    <div style={{ color: '#3498db' }}>
                      📱 {customer.phone}
                    </div>
                  )}
                  {customer.email && (
                    <div style={{ color: '#9b59b6' }}>
                      ✉️ {customer.email}
                    </div>
                  )}
                  <div style={{ color: '#f39c12' }}>
                    ⭐ نقاط الولاء: {formatNum(customer.loyaltyPoints || 0)}
                  </div>
                </div>
                
                <div style={{ fontSize: '14px', color: '#7f8c8d', marginTop: '5px' }}>
                  إجمالي المشتريات: {formatCurr(customer.totalSpent || 0)}
                  {customer.address && ` • ${customer.address}`}
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: '10px' }}>
                {hasPermission('manage_customers') && (
                  <>
                    <button 
                      onClick={() => handleEdit(customer)}
                      style={{ ...styles.button, padding: '8px 12px' }}
                    >
                      ✏️ تعديل
                    </button>
                    {customer.balance < 0 && (
                      <button 
                        onClick={() => {
                          const amount = prompt('أدخل مبلغ الدفعة:', Math.abs(customer.balance).toString());
                          if (amount) addPayment(customer, amount);
                        }}
                        style={{ ...styles.button, ...styles.buttonSuccess, padding: '8px 12px' }}
                      >
                        💰 سداد
                      </button>
                    )}
                  </>
                )}
                <a 
                  href={`/pos?customer=${customer.customerId}`}
                  style={{ ...styles.button, ...styles.buttonPrimary, padding: '8px 12px', textDecoration: 'none' }}
                >
                  🛒 بيع جديد
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      <div style={{ ...styles.card, marginTop: '20px' }}>
        <div style={{ ...styles.grid, ...styles.grid4, gap: '15px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>إجمالي العملاء</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2c3e50' }}>
              {formatNum(customers.length)}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>إجمالي المدينين</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#e74c3c' }}>
              {formatCurr(Math.abs(customers.filter(c => c.balance < 0).reduce((sum, c) => sum + c.balance, 0)))}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>إجمالي المشتريات</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#27ae60' }}>
              {formatCurr(customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0))}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>إجمالي نقاط الولاء</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f39c12' }}>
              {formatNum(customers.reduce((sum, c) => sum + (c.loyaltyPoints || 0), 0))}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Customer Modal */}
      {showModal && (
        <div style={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>{editingCustomer ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}</h2>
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
                  <label style={styles.label}>اسم العميل *</label>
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
                    style={{
                      ...styles.input,
                      borderColor: errors.phone ? '#e74c3c' : '#ddd'
                    }}
                  />
                  {errors.phone && (
                    <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '5px' }}>
                      {errors.phone}
                    </div>
                  )}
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
                  <label style={styles.label}>الرصيد الحالي</label>
                  <input
                    type="number"
                    name="balance"
                    value={formData.balance}
                    onChange={handleInputChange}
                    step="0.01"
                    style={styles.input}
                  />
                  <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                    (قيمة موجبة = لديه رصيد، قيمة سالبة = مدين)
                  </div>
                </div>

                <div>
                  <label style={styles.label}>إجمالي المشتريات</label>
                  <input
                    type="number"
                    name="totalSpent"
                    value={formData.totalSpent}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>نقاط الولاء الحالية</label>
                  <input
                    type="number"
                    name="loyaltyPoints"
                    value={formData.loyaltyPoints}
                    onChange={handleInputChange}
                    min="0"
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>نقاط لكل ريال</label>
                  <input
                    type="number"
                    name="pointsPerDollar"
                    value={formData.pointsPerDollar}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    style={styles.input}
                  />
                  <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                    (عدد النقاط التي يكسبها لكل ريال ينفقه)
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
                  {editingCustomer ? 'تحديث بيانات العميل' : 'إضافة العميل'}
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

export default Customers;