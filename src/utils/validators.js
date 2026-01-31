export const validateRequired = (value, fieldName) => {
  if (!value || value.toString().trim() === '') {
    return `${fieldName} مطلوب`;
  }
  return null;
};

export const validateNumber = (value, fieldName) => {
  if (isNaN(value) || value === '') {
    return `${fieldName} يجب أن يكون رقمًا`;
  }
  if (parseFloat(value) <= 0) {
    return `${fieldName} يجب أن يكون أكبر من صفر`;
  }
  return null;
};

export const validateEmail = (email) => {
  if (!email) return 'البريد الإلكتروني مطلوب';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'البريد الإلكتروني غير صحيح';
  }
  return null;
};

export const validatePhone = (phone) => {
  if (!phone) return 'رقم الهاتف مطلوب';
  const phoneRegex = /^(009665|9665|\+9665|05|5)(5|0|3|6|4|9|1|8|7)([0-9]{7})$/;
  if (!phoneRegex.test(phone)) {
    return 'رقم الهاتف غير صحيح (يجب أن يكون رقم سعودي)';
  }
  return null;
};

export const validatePassword = (password) => {
  if (!password) return 'كلمة المرور مطلوبة';
  if (password.length < 6) {
    return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل';
  }
  return null;
};

export const validateProduct = (product) => {
  const errors = {};
  
  if (!product.name || product.name.trim() === '') {
    errors.name = 'اسم المنتج مطلوب';
  }
  
  if (!product.costPrice || parseFloat(product.costPrice) <= 0) {
    errors.costPrice = 'سعر التكلفة يجب أن يكون أكبر من صفر';
  }
  
  if (!product.profitType) {
    errors.profitType = 'نوع الربح مطلوب';
  }
  
  if (!product.profitValue || parseFloat(product.profitValue) <= 0) {
    errors.profitValue = 'قيمة الربح يجب أن تكون أكبر من صفر';
  }
  
  if (!product.category || product.category.trim() === '') {
    errors.category = 'الفئة مطلوبة';
  }
  
  return Object.keys(errors).length === 0 ? null : errors;
};

export const validateCustomer = (customer) => {
  const errors = {};
  
  if (!customer.name || customer.name.trim() === '') {
    errors.name = 'اسم العميل مطلوب';
  }
  
  if (customer.phone) {
    const phoneError = validatePhone(customer.phone);
    if (phoneError) errors.phone = phoneError;
  }
  
  return Object.keys(errors).length === 0 ? null : errors;
};

export const validateSale = (sale) => {
  const errors = {};
  
  if (!sale.items || sale.items.length === 0) {
    errors.items = 'يجب إضافة منتجات للفاتورة';
  }
  
  if (!sale.paymentMethod) {
    errors.paymentMethod = 'طريقة الدفع مطلوبة';
  }
  
  if (sale.paymentMethod !== 'آجل' && sale.paid <= 0) {
    errors.paid = 'المبلغ المدفوع يجب أن يكون أكبر من صفر';
  }
  
  return Object.keys(errors).length === 0 ? null : errors;
};