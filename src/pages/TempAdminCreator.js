import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { styles } from '../utils/styles';

const TempAdminCreator = () => {
  const [formData, setFormData] = useState({
    name: 'المسؤول',
    email: 'admin@store.com',
    password: 'Admin123!',
    role: 'admin',
    storeId: 'main-store',
    language: 'ar'
  });
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const createInFirebaseAuth = async (email, password) => {
    try {
      console.log('Creating Firebase Auth user...');
      
      // Using REST API since we can't create users from frontend directly
      // This is for testing only - in production, use Firebase Console or Admin SDK
      const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=AIzaSyDQZ-NLc82G8CiEbu-ldmQIqygG4C_2DPg`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          password: password,
          returnSecureToken: true
        })
      });
      
      const data = await response.json();
      
      if (data.error) {
        if (data.error.message.includes('EMAIL_EXISTS')) {
          return { 
            success: true, 
            message: 'User already exists in Firebase Auth',
            uid: 'EXISTING_USER'
          };
        }
        throw new Error(data.error.message);
      }
      
      return { 
        success: true, 
        uid: data.localId,
        email: data.email,
        message: 'Firebase Auth user created'
      };
      
    } catch (error) {
      console.error('Firebase Auth creation error:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  };

  const createInFirestore = async (uid, userData) => {
    try {
      console.log('Creating Firestore document...');
      
      const response = await fetch(`https://firestore.googleapis.com/v1/projects/mypos-system-c3971/databases/(default)/documents/users/${uid}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            userId: { stringValue: uid },
            uid: { stringValue: uid },
            name: { stringValue: userData.name },
            email: { stringValue: userData.email },
            role: { stringValue: userData.role },
            storeId: { stringValue: userData.storeId },
            language: { stringValue: userData.language },
            permissions: { arrayValue: { values: [{ stringValue: 'all' }] } },
            isActive: { booleanValue: true },
            createdAt: { timestampValue: new Date().toISOString() },
            updatedAt: { timestampValue: new Date().toISOString() }
          }
        })
      });
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error.message);
      }
      
      return { 
        success: true, 
        message: 'Firestore document created',
        documentId: data.name?.split('/').pop()
      };
      
    } catch (error) {
      console.error('Firestore creation error:', error);
      return { 
        success: false, 
        error: error.message 
      };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      // Step 1: Create in Firebase Auth
      const authResult = await createInFirebaseAuth(formData.email, formData.password);
      
      if (!authResult.success) {
        setError(`Firebase Auth Error: ${authResult.error}`);
        return;
      }
      
      const uid = authResult.uid === 'EXISTING_USER' ? 'ymUUJi9krrdpv4RZAZMQXZTdYJX2' : authResult.uid;
      
      // Step 2: Create in Firestore
      const firestoreResult = await createInFirestore(uid, formData);
      
      if (!firestoreResult.success) {
        setError(`Firestore Error: ${firestoreResult.error}`);
        return;
      }
      
      setResult({
        success: true,
        message: '✅ Admin created successfully!',
        details: {
          email: formData.email,
          password: formData.password,
          uid: uid,
          firestoreDocument: firestoreResult.documentId || uid,
          note: 'User is ready for login'
        }
      });
      
    } catch (error) {
      setError(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickCreate = async () => {
    setLoading(true);
    
    // Predefined admin user
    const adminData = {
      name: 'المسؤول الرئيسي',
      email: 'superadmin@store.com',
      password: 'SuperAdmin123!',
      role: 'admin',
      storeId: 'main-store',
      language: 'ar'
    };
    
    setFormData(adminData);
    
    // Wait a moment then submit
    setTimeout(() => {
      const fakeEvent = { preventDefault: () => {} };
      handleSubmit(fakeEvent);
    }, 500);
  };

  return (
    <div style={{ ...styles.container, maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>🔧 أداة إنشاء المسؤولين</h1>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ ...styles.button }}
        >
          العودة للتطبيق
        </button>
      </div>
      
      <div style={{ ...styles.card, marginBottom: '20px', backgroundColor: '#fff3cd', borderColor: '#ffeaa7' }}>
        <h3 style={{ marginTop: 0, color: '#856404' }}>⚠️ هذه الصفحة مؤقتة للإعداد</h3>
        <p style={{ color: '#856404' }}>
          هذه الأداة لإنشاء مسؤولين في Firebase Authentication و Firestore. 
          بعد الانتهاء، يمكن حذف هذه الصفحة.
        </p>
      </div>
      
      {error && (
        <div style={{ ...styles.card, marginBottom: '20px', backgroundColor: '#f8d7da', borderColor: '#f5c6cb' }}>
          <h3 style={{ marginTop: 0, color: '#721c24' }}>❌ خطأ</h3>
          <p style={{ color: '#721c24' }}>{error}</p>
        </div>
      )}
      
      {result && (
        <div style={{ ...styles.card, marginBottom: '20px', backgroundColor: '#d4edda', borderColor: '#c3e6cb' }}>
          <h3 style={{ marginTop: 0, color: '#155724' }}>{result.message}</h3>
          <div style={{ color: '#155724' }}>
            <p><strong>البريد الإلكتروني:</strong> {result.details.email}</p>
            <p><strong>كلمة المرور:</strong> {result.details.password}</p>
            <p><strong>UID:</strong> {result.details.uid}</p>
            <p><strong>مستند Firestore:</strong> {result.details.firestoreDocument}</p>
            <p style={{ marginTop: '10px', fontWeight: 'bold' }}>
              يمكنك الآن تسجيل الدخول باستخدام هذه البيانات
            </p>
          </div>
        </div>
      )}
      
      <div style={{ ...styles.card }}>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={styles.label}>الاسم</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              style={styles.input}
              required
            />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={styles.label}>البريد الإلكتروني</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              style={styles.input}
              required
            />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={styles.label}>كلمة المرور</label>
            <input
              type="text"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              style={styles.input}
              required
            />
            <small style={{ color: '#6c757d' }}>يجب أن تحتوي على أحرف كبيرة وصغيرة وأرقام</small>
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={styles.label}>الدور</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleInputChange}
              style={styles.select}
            >
              <option value="admin">مسؤول</option>
              <option value="shopkeeper">صاحب متجر</option>
              <option value="cashier">كاشير</option>
            </select>
          </div>
          
          <div style={{ ...styles.flex, gap: '15px', marginTop: '30px' }}>
            <button
              type="submit"
              style={{ 
                ...styles.button, 
                ...styles.buttonPrimary, 
                flex: 1,
                padding: '15px',
                opacity: loading ? 0.7 : 1
              }}
              disabled={loading}
            >
              {loading ? 'جاري الإنشاء...' : 'إنشاء المستخدم'}
            </button>
            
            <button
              type="button"
              onClick={handleQuickCreate}
              style={{ 
                ...styles.button, 
                ...styles.buttonSuccess,
                flex: 1,
                padding: '15px'
              }}
              disabled={loading}
            >
              إنشاء مسؤول سوبر (تلقائي)
            </button>
          </div>
        </form>
      </div>
      
      <div style={{ ...styles.card, marginTop: '30px' }}>
        <h3>👥 المستخدمين الحاليين في النظام</h3>
        
        <div style={{ marginTop: '20px' }}>
          <button
            onClick={async () => {
              try {
                const response = await fetch('https://firestore.googleapis.com/v1/projects/mypos-system-c3971/databases/(default)/documents/users');
                const data = await response.json();
                
                if (data.documents) {
                  alert(`عدد المستخدمين: ${data.documents.length}\n\nانظر console للتفاصيل`);
                  console.log('All users:', data.documents);
                } else {
                  alert('لا يوجد مستخدمين');
                }
              } catch (e) {
                alert('خطأ في جلب البيانات');
              }
            }}
            style={{ ...styles.button, marginBottom: '15px' }}
          >
            عرض جميع المستخدمين في Firestore
          </button>
        </div>
        
        <div style={{ backgroundColor: '#f8f9fa', padding: '15px', borderRadius: '5px', marginTop: '15px' }}>
          <h4>المستخدمين المعروفين:</h4>
          <ul>
            <li><strong>admin@store.com</strong> - المسؤول الرئيسي (موجود)</li>
            <li><strong>test@store.com</strong> - مستخدم تجريبي (موجود)</li>
            <li><strong>superadmin@store.com</strong> - سيتم إنشاؤه بالأزرار أعلاه</li>
          </ul>
        </div>
      </div>
      
      <div style={{ ...styles.card, marginTop: '20px', backgroundColor: '#e7f3ff' }}>
        <h3>📝 ملاحظات للاستخدام:</h3>
        <ol style={{ paddingLeft: '20px' }}>
          <li>أدخل بيانات المسؤول الجديد</li>
          <li>انقر على "إنشاء المستخدم"</li>
          <li>إذا نجح الإنشاء، يمكن تسجيل الدخول فوراً</li>
          <li>للاختبار السريع، استخدم زر "إنشاء مسؤول سوبر"</li>
          <li>بعد الانتهاء، يمكن حذف هذه الصفحة</li>
        </ol>
      </div>
    </div>
  );
};

export default TempAdminCreator;