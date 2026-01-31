import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useOffline } from '../contexts/OfflineContext';
import { validateEmail, validatePassword } from '../utils/validators';
import { styles } from '../utils/styles';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const { t, isRTL } = useLanguage();
  const { isOnline } = useOffline();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate
    const newErrors = {};
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    
    if (emailError) newErrors.email = emailError;
    if (passwordError) newErrors.password = passwordError;
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setLoading(true);
    setErrors({});
    
    const result = await login(email, password);
    
    if (result.success) {
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      
      navigate('/dashboard');
    } else {
      setErrors({ general: result.error });
    }
    
    setLoading(false);
  };

  // Load remembered email
  React.useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  const containerStyle = {
    ...styles.container,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    minHeight: '100vh'
  };

  const loginCardStyle = {
    ...styles.card,
    width: '100%',
    maxWidth: '400px',
    margin: '20px',
    backgroundColor: 'white',
    boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
  };

  const inputStyle = {
    ...styles.input,
    padding: '12px',
    fontSize: '16px',
    marginBottom: '15px'
  };

  const buttonStyle = {
    ...styles.button,
    ...styles.buttonPrimary,
    width: '100%',
    padding: '12px',
    fontSize: '16px',
    marginTop: '10px',
    opacity: loading ? 0.7 : 1,
    cursor: loading ? 'not-allowed' : 'pointer'
  };

  const spinnerStyle = {
    ...styles.spinner,
    width: '20px',
    height: '20px',
    display: 'inline-block',
    marginRight: '10px',
    verticalAlign: 'middle'
  };

  const offlineBadgeStyle = {
    backgroundColor: '#f39c12',
    color: 'white',
    padding: '5px 10px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',
    marginBottom: '15px',
    textAlign: 'center'
  };

  return (
    <div style={containerStyle}>
      <div style={loginCardStyle}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{ color: '#2c3e50', marginBottom: '10px' }}>🏪 نظام نقاط البيع</h1>
          <p style={{ color: '#7f8c8d' }}>يعمل 100% دون إنترنت مع مزامنة تلقائية</p>
        </div>
        
        {!isOnline && (
          <div style={offlineBadgeStyle}>
            ⚠️ أنت تعمل دون اتصال - يمكنك تسجيل الدخول باستخدام بيانات مخزنة محلياً
          </div>
        )}
        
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
          <div style={{ marginBottom: '15px' }}>
            <label style={styles.label}>{t('email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                ...inputStyle,
                borderColor: errors.email ? '#e74c3c' : '#ddd'
              }}
              placeholder="example@store.com"
              dir="ltr"
            />
            {errors.email && (
              <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '5px' }}>
                {errors.email}
              </div>
            )}
          </div>
          
          <div style={{ marginBottom: '15px' }}>
            <label style={styles.label}>{t('password')}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                ...inputStyle,
                borderColor: errors.password ? '#e74c3c' : '#ddd'
              }}
              placeholder="••••••••"
              dir="ltr"
            />
            {errors.password && (
              <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '5px' }}>
                {errors.password}
              </div>
            )}
          </div>
          
          <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
            <label style={{ ...styles.flex, ...styles.alignCenter, gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ width: '16px', height: '16px' }}
              />
              <span>{t('rememberMe')}</span>
            </label>
            
            <button 
              type="button" 
              onClick={() => alert('نسيت كلمة المرور - اتصل بالمسؤول')}
              style={{ 
                background: 'none', 
                border: 'none', 
                color: '#3498db', 
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              {t('forgotPassword')}
            </button>
          </div>
          
          <button 
            type="submit" 
            style={buttonStyle}
            disabled={loading}
          >
            {loading ? (
              <>
                <div style={spinnerStyle}></div>
                {t('loading')}
              </>
            ) : (
              t('login')
            )}
          </button>
        </form>
        
        <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #eee' }}>
          <h3 style={{ marginBottom: '10px', color: '#2c3e50' }}>معلومات تسجيل الدخول للاختبار:</h3>
          <div style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '15px', 
            borderRadius: '5px',
            fontSize: '12px'
          }}>
            <div style={{ marginBottom: '5px' }}>
              <strong>مسؤول:</strong> admin@store.com / admin123
            </div>
            <div style={{ marginBottom: '5px' }}>
              <strong>صاحب متجر:</strong> shop@store.com / shop123
            </div>
            <div>
              <strong>كاشير:</strong> cashier@store.com / cashier123
            </div>
          </div>
        </div>
        
        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '12px', color: '#7f8c8d' }}>
          <p>© {new Date().getFullYear()} نظام نقاط البيع - جميع الحقوق محفوظة</p>
          <p>الإصدار 1.0.0 - يدعم العمل دون إنترنت</p>
        </div>
      </div>
    </div>
  );
};

export default Login;