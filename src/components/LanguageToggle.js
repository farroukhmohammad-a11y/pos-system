import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { styles } from '../utils/styles';

const LanguageToggle = () => {
  const { language, toggleLanguage, isArabic } = useLanguage();
  
  const buttonStyle = {
    ...styles.button,
    backgroundColor: isArabic ? '#2c3e50' : '#3498db',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px'
  };
  
  return (
    <button 
      onClick={toggleLanguage}
      style={buttonStyle}
      title={isArabic ? 'Switch to English' : 'التغيير إلى العربية'}
    >
      <span style={{ fontSize: '18px' }}>
        {isArabic ? 'EN' : 'ع'}
      </span>
      <span>
        {isArabic ? 'English' : 'العربية'}
      </span>
    </button>
  );
};

export default LanguageToggle;