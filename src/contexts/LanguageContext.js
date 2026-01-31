import React, { createContext, useState, useContext, useEffect } from 'react';
import { LANGUAGES } from '../utils/constants';
import { toArabicNumbers, formatNumber } from '../utils/helpers';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(LANGUAGES.AR);
  const [isRTL, setIsRTL] = useState(true);

  // Translations dictionary
  const translations = {
    en: {
      // Common
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      search: 'Search',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      warning: 'Warning',
      confirm: 'Confirm',
      yes: 'Yes',
      no: 'No',
      
      // Login
      login: 'Login',
      logout: 'Logout',
      email: 'Email',
      password: 'Password',
      rememberMe: 'Remember Me',
      forgotPassword: 'Forgot Password?',
      
      // Dashboard
      dashboard: 'Dashboard',
      totalSales: 'Total Sales',
      todaySales: 'Today Sales',
      totalProducts: 'Total Products',
      lowStock: 'Low Stock',
      recentSales: 'Recent Sales',
      topProducts: 'Top Products',
      
      // POS
      pos: 'Point of Sale',
      addProduct: 'Add Product',
      quantity: 'Quantity',
      price: 'Price',
      total: 'Total',
      subtotal: 'Subtotal',
      discount: 'Discount',
      tax: 'Tax',
      grandTotal: 'Grand Total',
      paymentMethod: 'Payment Method',
      cash: 'Cash',
      card: 'Card',
      credit: 'Credit',
      paid: 'Paid',
      change: 'Change',
      completeSale: 'Complete Sale',
      printReceipt: 'Print Receipt',
      
      // Products
      products: 'Products',
      productName: 'Product Name',
      barcode: 'Barcode',
      sku: 'SKU',
      category: 'Category',
      costPrice: 'Cost Price',
      sellingPrice: 'Selling Price',
      profit: 'Profit',
      stock: 'Stock',
      minStock: 'Min Stock',
      supplier: 'Supplier',
      addNewProduct: 'Add New Product',
      editProduct: 'Edit Product',
      
      // Customers
      customers: 'Customers',
      customerName: 'Customer Name',
      phone: 'Phone',
      balance: 'Balance',
      totalSpent: 'Total Spent',
      loyaltyPoints: 'Loyalty Points',
      addCustomer: 'Add Customer',
      
      // Sales
      sales: 'Sales',
      saleNumber: 'Sale Number',
      date: 'Date',
      cashier: 'Cashier',
      status: 'Status',
      actions: 'Actions',
      viewDetails: 'View Details',
      refund: 'Refund',
      
      // Settings
      settings: 'Settings',
      storeSettings: 'Store Settings',
      storeName: 'Store Name',
      currency: 'Currency',
      taxRate: 'Tax Rate',
      defaultProfit: 'Default Profit %',
      loyaltyRate: 'Loyalty Points Rate',
      syncInterval: 'Sync Interval (min)',
      users: 'Users',
      roles: 'Roles',
      permissions: 'Permissions',
      
      // Admin
      admin: 'Admin',
      userManagement: 'User Management',
      systemSettings: 'System Settings',
      backup: 'Backup',
      restore: 'Restore',
      logs: 'Logs'
    },
    
    ar: {
      // Common
      save: 'حفظ',
      cancel: 'إلغاء',
      delete: 'حذف',
      edit: 'تعديل',
      search: 'بحث',
      loading: 'جاري التحميل...',
      error: 'خطأ',
      success: 'نجاح',
      warning: 'تحذير',
      confirm: 'تأكيد',
      yes: 'نعم',
      no: 'لا',
      
      // Login
      login: 'تسجيل الدخول',
      logout: 'تسجيل الخروج',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      rememberMe: 'تذكرني',
      forgotPassword: 'نسيت كلمة المرور؟',
      
      // Dashboard
      dashboard: 'لوحة التحكم',
      totalSales: 'إجمالي المبيعات',
      todaySales: 'مبيعات اليوم',
      totalProducts: 'إجمالي المنتجات',
      lowStock: 'منخفض المخزون',
      recentSales: 'المبيعات الأخيرة',
      topProducts: 'أفضل المنتجات',
      
      // POS
      pos: 'نقطة البيع',
      addProduct: 'إضافة منتج',
      quantity: 'الكمية',
      price: 'السعر',
      total: 'الإجمالي',
      subtotal: 'المجموع الفرعي',
      discount: 'الخصم',
      tax: 'الضريبة',
      grandTotal: 'الإجمالي الكلي',
      paymentMethod: 'طريقة الدفع',
      cash: 'نقدي',
      card: 'بطاقة',
      credit: 'آجل',
      paid: 'المدفوع',
      change: 'الباقي',
      completeSale: 'إتمام البيع',
      printReceipt: 'طباعة الفاتورة',
      
      // Products
      products: 'المنتجات',
      productName: 'اسم المنتج',
      barcode: 'الباركود',
      sku: 'رمز المنتج',
      category: 'الفئة',
      costPrice: 'سعر التكلفة',
      sellingPrice: 'سعر البيع',
      profit: 'الربح',
      stock: 'المخزون',
      minStock: 'الحد الأدنى',
      supplier: 'المورد',
      addNewProduct: 'إضافة منتج جديد',
      editProduct: 'تعديل المنتج',
      
      // Customers
      customers: 'العملاء',
      customerName: 'اسم العميل',
      phone: 'الهاتف',
      balance: 'الرصيد',
      totalSpent: 'إجمالي المشتريات',
      loyaltyPoints: 'نقاط الولاء',
      addCustomer: 'إضافة عميل',
      
      // Sales
      sales: 'المبيعات',
      saleNumber: 'رقم الفاتورة',
      date: 'التاريخ',
      cashier: 'الكاشير',
      status: 'الحالة',
      actions: 'الإجراءات',
      viewDetails: 'عرض التفاصيل',
      refund: 'استرجاع',
      
      // Settings
      settings: 'الإعدادات',
      storeSettings: 'إعدادات المتجر',
      storeName: 'اسم المتجر',
      currency: 'العملة',
      taxRate: 'نسبة الضريبة',
      defaultProfit: 'نسبة الربح الافتراضية',
      loyaltyRate: 'معدل نقاط الولاء',
      syncInterval: 'فترة المزامنة (دقيقة)',
      users: 'المستخدمين',
      roles: 'الصلاحيات',
      permissions: 'الصلاحيات',
      
      // Admin
      admin: 'المسؤول',
      userManagement: 'إدارة المستخدمين',
      systemSettings: 'إعدادات النظام',
      backup: 'نسخ احتياطي',
      restore: 'استعادة',
      logs: 'سجلات النظام'
    }
  };

  // Format number based on language and role
  const formatNumberWithRole = (num, isAdmin = false) => {
    if (isAdmin) {
      // Admin sees English numbers
      return formatNumber(num, LANGUAGES.EN);
    } else {
      // Regular users see Arabic numbers
      return formatNumber(num, language);
    }
  };

  // Format currency based on language and role
  const formatCurrencyWithRole = (amount, currency = 'ليرة', isAdmin = false) => {
    const formattedNumber = formatNumberWithRole(amount, isAdmin);
    
    if (isAdmin) {
      return `${currency} ${formattedNumber}`;
    } else {
      return `${formattedNumber} ${currency}`;
    }
  };

  // Toggle language
  const toggleLanguage = () => {
    const newLang = language === LANGUAGES.AR ? LANGUAGES.EN : LANGUAGES.AR;
    setLanguage(newLang);
    setIsRTL(newLang === LANGUAGES.AR);
    localStorage.setItem('preferredLanguage', newLang);
    
    // Update document direction
    document.documentElement.dir = newLang === LANGUAGES.AR ? 'rtl' : 'ltr';
    document.documentElement.lang = newLang;
  };

  // Set language
  const setLanguageWithSave = (lang) => {
    setLanguage(lang);
    setIsRTL(lang === LANGUAGES.AR);
    localStorage.setItem('preferredLanguage', lang);
    
    // Update document direction
    document.documentElement.dir = lang === LANGUAGES.AR ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  };

  // Get translation
  const t = (key) => {
    return translations[language]?.[key] || key;
  };

  // Initialize language from localStorage or browser
  useEffect(() => {
    const savedLanguage = localStorage.getItem('preferredLanguage');
    const browserLang = navigator.language.startsWith('ar') ? LANGUAGES.AR : LANGUAGES.EN;
    
    const lang = savedLanguage || browserLang || LANGUAGES.AR;
    setLanguageWithSave(lang);
  }, []);

  const value = {
    language,
    setLanguage: setLanguageWithSave,
    toggleLanguage,
    isRTL,
    t,
    formatNumber: formatNumberWithRole,
    formatCurrency: formatCurrencyWithRole,
    isArabic: language === LANGUAGES.AR,
    isEnglish: language === LANGUAGES.EN
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};