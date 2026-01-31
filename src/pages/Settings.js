import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useOffline } from '../contexts/OfflineContext';
import { getAllItems, addItem, updateItem } from '../services/offlineDB';
import { DEFAULT_SETTINGS } from '../utils/constants';
import { formatNumber } from '../utils/helpers';
import { styles } from '../utils/styles';

const Settings = () => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [users, setUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'cashier',
    isActive: true
  });

  const { t } = useLanguage();
  const { userData, hasPermission } = useAuth();
  const { updateSyncInterval } = useOffline();

  useEffect(() => {
    loadSettings();
    loadUsers();
  }, []);

  const loadSettings = async () => {
    try {
      const settingsData = await getAllItems('settings');
      if (settingsData && settingsData.length > 0) {
        setSettings(settingsData[0]);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const usersData = await getAllItems('users');
      setUsers(usersData || []);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      
      // Update sync interval if changed
      if (settings.syncInterval !== DEFAULT_SETTINGS.syncInterval) {
        updateSyncInterval(settings.syncInterval);
      }
      
      // Save to offline DB
      const settingsData = {
        ...settings,
        storeId: 'main-store',
        updatedAt: new Date().toISOString()
      };
      
      const existingSettings = await getAllItems('settings');
      if (existingSettings && existingSettings.length > 0) {
        await updateItem('settings', 'main-store', settingsData);
      } else {
        await addItem('settings', {
          ...settingsData,
          createdAt: new Date().toISOString()
        });
      }
      
      alert('تم حفظ الإعدادات بنجاح');
      
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('حدث خطأ أثناء حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    
    if (!userForm.name || !userForm.email || (!editingUser && !userForm.password)) {
      alert('الرجاء ملء جميع الحقول المطلوبة');
      return;
    }
    
    try {
      const userData = {
        userId: editingUser?.userId || Date.now().toString(),
        uid: editingUser?.uid || '',
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
        storeId: 'main-store',
        language: 'ar',
        permissions: [],
        isActive: userForm.isActive,
        lastLogin: editingUser?.lastLogin || null,
        createdAt: editingUser?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        offline: true,
        synced: false
      };
      
      // Only include password for new users
      if (!editingUser && userForm.password) {
        userData.password = userForm.password; // In production, hash this
      }
      
      if (editingUser) {
        await updateItem('users', editingUser.userId, userData);
      } else {
        await addItem('users', userData);
      }
      
      setShowUserModal(false);
      resetUserForm();
      loadUsers();
      
      alert(`تم ${editingUser ? 'تحديث' : 'إضافة'} المستخدم بنجاح`);
      
    } catch (error) {
      console.error('Error saving user:', error);
      alert('حدث خطأ أثناء حفظ المستخدم');
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setUserForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      isActive: user.isActive
    });
    setShowUserModal(true);
  };

  const handleDeleteUser = async (userId) => {
    if (userId === userData?.userId) {
      alert('لا يمكنك حذف حسابك الخاص');
      return;
    }
    
    if (!window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;
    
    try {
      await updateItem('users', userId, { isActive: false });
      loadUsers();
      alert('تم تعطيل المستخدم بنجاح');
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('حدث خطأ أثناء حذف المستخدم');
    }
  };

  const resetUserForm = () => {
    setUserForm({
      name: '',
      email: '',
      password: '',
      role: 'cashier',
      isActive: true
    });
    setEditingUser(null);
  };

  const tabs = [
    { id: 'general', label: 'الإعدادات العامة', icon: '⚙️' },
    { id: 'profit', label: 'إعدادات الربح', icon: '💰' },
    { id: 'loyalty', label: 'برنامج الولاء', icon: '⭐' },
    { id: 'sync', label: 'المزامنة', icon: '🔄' },
    { id: 'receipt', label: 'إعدادات الفاتورة', icon: '🧾' },
    { id: 'users', label: 'المستخدمين', icon: '👥' }
  ];

  if (loading) {
    return (
      <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
        <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
        <p>جاري تحميل الإعدادات...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>⚙️ {t('settings')}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={saveSettings}
            style={{ ...styles.button, ...styles.buttonPrimary }}
            disabled={saving}
          >
            {saving ? 'جاري الحفظ...' : '💾 حفظ الإعدادات'}
          </button>
          <button 
            onClick={loadSettings}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 تحديث
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ 
        display: 'flex', 
        gap: '10px', 
        marginBottom: '20px', 
        borderBottom: '1px solid #ddd',
        paddingBottom: '10px',
        overflowX: 'auto'
      }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 20px',
              backgroundColor: activeTab === tab.id ? '#3498db' : 'transparent',
              color: activeTab === tab.id ? 'white' : '#333',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: activeTab === tab.id ? 'bold' : 'normal',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* General Settings */}
      {activeTab === 'general' && (
        <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
          <div style={styles.card}>
            <h3>معلومات المتجر</h3>
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>اسم المتجر</label>
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) => handleSettingChange('storeName', e.target.value)}
                style={styles.input}
              />
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>العملة</label>
              <select
                value={settings.currency}
                onChange={(e) => handleSettingChange('currency', e.target.value)}
                style={styles.select}
              >
                <option value="ليرة">ليرة سورية (ل.س)</option>
                <option value="$">دولار ($)</option>
                <option value="€">يورو (€)</option>
                <option value="£">جنيه (£)</option>
                <option value="د.إ">درهم إماراتي (د.إ)</option>
              </select>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>نسبة الضريبة (%)</label>
              <input
                type="number"
                value={settings.taxRate}
                onChange={(e) => handleSettingChange('taxRate', parseFloat(e.target.value) || 0)}
                step="0.01"
                min="0"
                max="100"
                style={styles.input}
              />
            </div>
          </div>
          
          <div style={styles.card}>
            <h3>إعدادات النظام</h3>
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>اللغة الافتراضية</label>
              <select
                value={settings.language || 'ar'}
                onChange={(e) => handleSettingChange('language', e.target.value)}
                style={styles.select}
              >
                <option value="ar">العربية</option>
                <option value="en">الإنجليزية</option>
              </select>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>نظام الأرقام</label>
              <select
                value={settings.numberFormat || 'arabic'}
                onChange={(e) => handleSettingChange('numberFormat', e.target.value)}
                style={styles.select}
              >
                <option value="arabic">أرقام عربية للمستخدمين</option>
                <option value="english">أرقام إنجليزية للمسؤولين</option>
              </select>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>تنسيق التاريخ</label>
              <select
                value={settings.dateFormat || 'ar-SA'}
                onChange={(e) => handleSettingChange('dateFormat', e.target.value)}
                style={styles.select}
              >
                <option value="ar-SA">هـ/م/س (عربي)</option>
                <option value="en-US">م/س/هـ (إنجليزي)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Profit Settings */}
      {activeTab === 'profit' && (
        <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
          <div style={styles.card}>
            <h3>إعدادات الربح الافتراضية</h3>
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>نسبة الربح الافتراضية (%)</label>
              <input
                type="number"
                value={settings.defaultProfitPercentage}
                onChange={(e) => handleSettingChange('defaultProfitPercentage', parseFloat(e.target.value) || 0)}
                step="0.01"
                min="0"
                max="1000"
                style={styles.input}
              />
              <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                هذه النسبة تستخدم للمنتجات الجديدة ما لم يتم تحديد قيمة مختلفة
              </div>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>نوع الربح الافتراضي</label>
              <select
                value={settings.defaultProfitType || 'percentage'}
                onChange={(e) => handleSettingChange('defaultProfitType', e.target.value)}
                style={styles.select}
              >
                <option value="percentage">نسبة مئوية</option>
                <option value="fixed">مبلغ ثابت</option>
                <option value="specific">سعر بيع محدد</option>
              </select>
            </div>
          </div>
          
          <div style={styles.card}>
            <h3>نصائح الربح</h3>
            <div style={{ 
              backgroundColor: '#e3f2fd', 
              padding: '15px', 
              borderRadius: '5px',
              marginTop: '15px'
            }}>
              <h4 style={{ marginTop: 0 }}>كيفية حساب الربح:</h4>
              <ul style={{ margin: '10px 0', paddingRight: '20px' }}>
                <li style={{ marginBottom: '5px' }}><strong>نسبة مئوية:</strong> سعر البيع = سعر التكلفة × (1 + النسبة/100)</li>
                <li style={{ marginBottom: '5px' }}><strong>مبلغ ثابت:</strong> سعر البيع = سعر التكلفة + المبلغ الثابت</li>
                <li><strong>سعر بيع محدد:</strong> تستخدم السعر الذي تحدده مباشرة</li>
              </ul>
            </div>
            
            <div style={{ 
              backgroundColor: '#d5f4e6', 
              padding: '15px', 
              borderRadius: '5px',
              marginTop: '15px'
            }}>
              <h4 style={{ marginTop: 0 }}>مثال عملي:</h4>
              <p>سعر التكلفة: 100 ليرة</p>
                          <p>نسبة ربح 30%: سعر البيع = 130 ليرة</p>
                          <p>ربح مبلغ ثابت 50 ليرة: سعر البيع = 150 ليرة</p>
            </div>
          </div>
        </div>
      )}

      {/* Loyalty Settings */}
      {activeTab === 'loyalty' && (
        <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
          <div style={styles.card}>
            <h3>برنامج نقاط الولاء</h3>
            <div style={{ marginTop: '15px' }}>
                          <label style={styles.label}>نقاط لكل ليرة</label>
              <input
                type="number"
                value={settings.loyaltyPointsRate}
                onChange={(e) => handleSettingChange('loyaltyPointsRate', parseFloat(e.target.value) || 0)}
                step="0.01"
                min="0"
                max="100"
                style={styles.input}
              />
              <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                عدد النقاط التي يكسبها العميل لكل ليرة ينفقها
              </div>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>نظام المكافآت</label>
              <div style={{ marginTop: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                  <input type="checkbox" checked={true} onChange={() => {}} />
                  <span>تفعيل برنامج الولاء</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                  <input type="checkbox" checked={true} onChange={() => {}} />
                  <span>إظهار نقاط الولاء في الفاتورة</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input type="checkbox" checked={false} onChange={() => {}} />
                  <span>خصومات تلقائية بناءً على النقاط</span>
                </label>
              </div>
            </div>
          </div>
          
          <div style={styles.card}>
            <h3>مستويات الولاء</h3>
            <div style={{ marginTop: '15px' }}>
              <div style={{ 
                backgroundColor: '#f8f9fa', 
                padding: '15px', 
                borderRadius: '5px',
                marginBottom: '10px'
              }}>
                <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                  <span><strong>المستوى الأساسي</strong></span>
                  <span style={{ color: '#f39c12' }}>0 - 499 نقطة</span>
                </div>
                <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                                  1 نقطة لكل ليرة
                </div>
              </div>
              
              <div style={{ 
                backgroundColor: '#e3f2fd', 
                padding: '15px', 
                borderRadius: '5px',
                marginBottom: '10px'
              }}>
                <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                  <span><strong>المستوى الفضي</strong></span>
                  <span style={{ color: '#95a5a6' }}>500 - 1999 نقطة</span>
                </div>
                <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                  1.5 نقطة لكل ليرة + خصم 5%
                </div>
              </div>
              
              <div style={{ 
                backgroundColor: '#fff3cd', 
                padding: '15px', 
                borderRadius: '5px'
              }}>
                <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                  <span><strong>المستوى الذهبي</strong></span>
                  <span style={{ color: '#f39c12' }}>2000+ نقطة</span>
                </div>
                <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                  2 نقطة لكل ليرة + خصم 10% + هدايا خاصة
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sync Settings */}
      {activeTab === 'sync' && (
        <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
          <div style={styles.card}>
            <h3>إعدادات المزامنة</h3>
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>فترة المزامنة التلقائية (دقيقة)</label>
              <input
                type="number"
                value={settings.syncInterval}
                onChange={(e) => handleSettingChange('syncInterval', parseInt(e.target.value) || 60)}
                min="1"
                max="1440"
                style={styles.input}
              />
              <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                سيتم مزامنة البيانات تلقائياً كل {settings.syncInterval} دقيقة عند الاتصال بالإنترنت
              </div>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>حد البيانات للرفع</label>
              <select
                value={settings.syncLimit || 'all'}
                onChange={(e) => handleSettingChange('syncLimit', e.target.value)}
                style={styles.select}
              >
                <option value="all">مزامنة جميع البيانات</option>
                <option value="30days">آخر 30 يوماً فقط</option>
                <option value="7days">آخر 7 أيام فقط</option>
                <option value="today">بيانات اليوم فقط</option>
              </select>
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>إعدادات حل التعارض</label>
              <select
                value={settings.conflictResolution || 'server'}
                onChange={(e) => handleSettingChange('conflictResolution', e.target.value)}
                style={styles.select}
              >
                <option value="server">الأسبقية للسيرفر (آخر تحديث)</option>
                <option value="client">الأسبقية للجهاز المحلي</option>
                <option value="manual">طلب التدخل اليدوي</option>
              </select>
            </div>
          </div>
          
          <div style={styles.card}>
            <h3>حالة المزامنة</h3>
            <div style={{ marginTop: '15px' }}>
              <div style={{ 
                backgroundColor: '#f8f9fa', 
                padding: '15px', 
                borderRadius: '5px',
                marginBottom: '15px'
              }}>
                <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                  <span>آخر مزامنة:</span>
                  <span>لم تتم المزامنة بعد</span>
                </div>
                <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                  <span>البيانات المعلقة:</span>
                  <span>0 عنصر</span>
                </div>
                <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                  <span>حجم البيانات المحلية:</span>
                  <span>~2.5 ميجابايت</span>
                </div>
              </div>
              
              <div style={{ ...styles.flex, gap: '10px' }}>
                <button 
                  onClick={() => alert('سيتم مزامنة البيانات الآن')}
                  style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
                >
                  🔄 مزامنة يدوية
                </button>
                <button 
                  onClick={() => {
                    if (window.confirm('هل أنت متأكد من حذف جميع البيانات المحلية؟')) {
                      localStorage.clear();
                      alert('تم حذف البيانات المحلية');
                    }
                  }}
                  style={{ ...styles.button, ...styles.buttonDanger, flex: 1 }}
                >
                  🗑️ مسح البيانات المحلية
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Settings */}
      {activeTab === 'receipt' && (
        <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
          <div style={styles.card}>
            <h3>إعدادات الفاتورة</h3>
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>عنوان الفاتورة</label>
              <textarea
                value={settings.receiptHeader || ''}
                onChange={(e) => handleSettingChange('receiptHeader', e.target.value)}
                style={{
                  ...styles.input,
                  minHeight: '60px',
                  resize: 'vertical'
                }}
                placeholder="اسم المتجر
العنوان
هاتف المتجر"
              />
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>تذييل الفاتورة</label>
              <textarea
                value={settings.receiptFooter || ''}
                onChange={(e) => handleSettingChange('receiptFooter', e.target.value)}
                style={{
                  ...styles.input,
                  minHeight: '60px',
                  resize: 'vertical'
                }}
                placeholder="شكراً لتسوقكم معنا
نعتز بثقتكم
للشكاوى والاقتراحات: ٠٥٠٠٠٠٠٠٠٠"
              />
            </div>
            
            <div style={{ marginTop: '15px' }}>
              <label style={styles.label}>مقاس الورق</label>
              <select
                value={settings.receiptPaperSize || '80mm'}
                onChange={(e) => handleSettingChange('receiptPaperSize', e.target.value)}
                style={styles.select}
              >
                <option value="80mm">80mm (طابعات حرارية)</option>
                <option value="A4">A4 (طابعات عادية)</option>
                <option value="letter">Letter</option>
              </select>
            </div>
          </div>
          
          <div style={styles.card}>
            <h3>محتوى الفاتورة</h3>
            <div style={{ marginTop: '15px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <input 
                  type="checkbox" 
                  checked={settings.showTax || false}
                  onChange={(e) => handleSettingChange('showTax', e.target.checked)}
                />
                <span>إظهار الضريبة في الفاتورة</span>
              </label>
              
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <input 
                  type="checkbox" 
                  checked={settings.showLoyaltyPoints || true}
                  onChange={(e) => handleSettingChange('showLoyaltyPoints', e.target.checked)}
                />
                <span>إظهار نقاط الولاء المكتسبة</span>
              </label>
              
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <input 
                  type="checkbox" 
                  checked={settings.showBarcode || true}
                  onChange={(e) => handleSettingChange('showBarcode', e.target.checked)}
                />
                <span>إظهار الباركود على الفاتورة</span>
              </label>
              
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <input 
                  type="checkbox" 
                  checked={settings.showCashierName || true}
                  onChange={(e) => handleSettingChange('showCashierName', e.target.checked)}
                />
                <span>إظهار اسم الكاشير</span>
              </label>
              
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input 
                  type="checkbox" 
                  checked={settings.autoPrint || false}
                  onChange={(e) => handleSettingChange('autoPrint', e.target.checked)}
                />
                <span>الطباعة التلقائية بعد كل بيع</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Users Management */}
      {activeTab === 'users' && (
        <div>
          <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
            <h3>إدارة المستخدمين</h3>
            {hasPermission('manage_users') && (
              <button 
                onClick={() => { resetUserForm(); setShowUserModal(true); }}
                style={{ ...styles.button, ...styles.buttonPrimary }}
              >
                ➕ إضافة مستخدم جديد
              </button>
            )}
          </div>
          
          <div style={styles.card}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.tableHeader}>الاسم</th>
                  <th style={styles.tableHeader}>البريد الإلكتروني</th>
                  <th style={styles.tableHeader}>الدور</th>
                  <th style={styles.tableHeader}>الحالة</th>
                  <th style={styles.tableHeader}>آخر دخول</th>
                  {hasPermission('manage_users') && (
                    <th style={styles.tableHeader}>الإجراءات</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {users.map((user, index) => (
                  <tr key={user.userId} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                    <td style={styles.tableCell}>
                      <div style={{ fontWeight: 'bold' }}>{user.name}</div>
                      {user.userId === userData?.userId && (
                        <div style={{ fontSize: '10px', color: '#3498db' }}>(أنت)</div>
                      )}
                    </td>
                    <td style={styles.tableCell}>{user.email}</td>
                    <td style={styles.tableCell}>
                      <span style={{
                        backgroundColor: user.role === 'admin' ? '#e74c3c' :
                                        user.role === 'shopkeeper' ? '#f39c12' : '#3498db',
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontSize: '12px'
                      }}>
                        {user.role === 'admin' ? 'مسؤول' :
                         user.role === 'shopkeeper' ? 'صاحب متجر' : 'كاشير'}
                      </span>
                    </td>
                    <td style={styles.tableCell}>
                      <span style={{
                        ...styles.badge,
                        ...(user.isActive ? styles.badgeSuccess : styles.badgeDanger)
                      }}>
                        {user.isActive ? 'نشط' : 'معطل'}
                      </span>
                    </td>
                    <td style={styles.tableCell}>
                      {user.lastLogin ? new Date(user.lastLogin).toLocaleString('ar-SA') : 'لم يسجل دخول'}
                    </td>
                    {hasPermission('manage_users') && (
                      <td style={styles.tableCell}>
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button 
                            onClick={() => handleEditUser(user)}
                            style={{ ...styles.button, padding: '5px 10px', fontSize: '12px' }}
                            disabled={user.userId === userData?.userId}
                          >
                            ✏️ تعديل
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(user.userId)}
                            style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px', fontSize: '12px' }}
                            disabled={user.userId === userData?.userId}
                          >
                            🗑️ حذف
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Modal */}
      {showUserModal && (
        <div style={styles.modalOverlay} onClick={() => { setShowUserModal(false); resetUserForm(); }}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>{editingUser ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}</h2>
              <button 
                onClick={() => { setShowUserModal(false); resetUserForm(); }}
                style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleUserSubmit}>
              <div style={{ marginBottom: '15px' }}>
                <label style={styles.label}>اسم المستخدم *</label>
                <input
                  type="text"
                  value={userForm.name}
                  onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
                  style={styles.input}
                  required
                />
              </div>
              
              <div style={{ marginBottom: '15px' }}>
                <label style={styles.label}>البريد الإلكتروني *</label>
                <input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                  style={styles.input}
                  required
                />
              </div>
              
              {!editingUser && (
                <div style={{ marginBottom: '15px' }}>
                  <label style={styles.label}>كلمة المرور *</label>
                  <input
                    type="password"
                    value={userForm.password}
                    onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                    style={styles.input}
                    required={!editingUser}
                    minLength="6"
                  />
                  <div style={{ fontSize: '12px', color: '#7f8c8d', marginTop: '5px' }}>
                    يجب أن تكون كلمة المرور 6 أحرف على الأقل
                  </div>
                </div>
              )}
              
              <div style={{ marginBottom: '15px' }}>
                <label style={styles.label}>الدور *</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value }))}
                  style={styles.select}
                >
                  <option value="cashier">كاشير</option>
                  <option value="shopkeeper">صاحب متجر</option>
                  <option value="admin">مسؤول</option>
                </select>
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox"
                    checked={userForm.isActive}
                    onChange={(e) => setUserForm(prev => ({ ...prev, isActive: e.target.checked }))}
                  />
                  <span>حساب نشط</span>
                </label>
              </div>
              
              <div style={{ ...styles.flex, gap: '10px' }}>
                <button 
                  type="submit"
                  style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
                >
                  {editingUser ? 'تحديث المستخدم' : 'إضافة المستخدم'}
                </button>
                <button 
                  type="button"
                  onClick={() => { setShowUserModal(false); resetUserForm(); }}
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

export default Settings;