import { LANGUAGES } from './constants';

// Convert English numbers to Arabic
export const toArabicNumbers = (num) => {
  if (num === null || num === undefined) return '';
  
  const englishNumbers = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  
  return num.toString().replace(/[0-9]/g, (digit) => {
    return arabicNumbers[englishNumbers.indexOf(digit)];
  });
};

// Convert Arabic numbers to English
export const toEnglishNumbers = (str) => {
  if (!str) return '';
  
  const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const englishNumbers = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  
  return str.toString().replace(/[٠-٩]/g, (digit) => {
    return englishNumbers[arabicNumbers.indexOf(digit)];
  });
};

// Format number based on language
export const formatNumber = (num, language = LANGUAGES.AR) => {
  if (num === null || num === undefined) return '';
  
  const englishFormatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
  
  if (language === LANGUAGES.AR) {
    return toArabicNumbers(englishFormatted);
  }
  
  return englishFormatted;
};

// Format currency based on language
export const formatCurrency = (amount, currency = 'ريال', language = LANGUAGES.AR) => {
  const formattedNumber = formatNumber(amount, language);
  return language === LANGUAGES.AR 
    ? `${formattedNumber} ${currency}`
    : `${currency} ${formattedNumber}`;
};

// Generate unique ID
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Format date for display
export const formatDate = (date, language = LANGUAGES.AR) => {
  const d = new Date(date);
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  
  return d.toLocaleDateString(language === LANGUAGES.AR ? 'ar-SA' : 'en-US', options);
};

// Calculate profit
export const calculateProfit = (costPrice, profitType, profitValue) => {
  switch (profitType) {
    case 'fixed':
      return costPrice + profitValue;
    case 'percentage':
      return costPrice * (1 + profitValue / 100);
    case 'specific':
      return profitValue;
    default:
      return costPrice;
  }
};

// Validate phone number (Saudi format)
export const validatePhone = (phone) => {
  const phoneRegex = /^(009665|9665|\+9665|05|5)(5|0|3|6|4|9|1|8|7)([0-9]{7})$/;
  return phoneRegex.test(phone);
};

// Validate email
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Debounce function
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Deep clone object
export const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

// Group array by key
export const groupBy = (array, key) => {
  return array.reduce((result, currentValue) => {
    const keyValue = currentValue[key];
    if (!result[keyValue]) {
      result[keyValue] = [];
    }
    result[keyValue].push(currentValue);
    return result;
  }, {});
};

// Generate receipt number
export const generateReceiptNumber = () => {
  const date = new Date();
  const year = date.getFullYear().toString().substr(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  
  return `INV-${year}${month}${day}-${random}`;
};

// Calculate loyalty points
export const calculateLoyaltyPoints = (amount, pointsRate = 1) => {
  return Math.floor(amount * pointsRate);
};