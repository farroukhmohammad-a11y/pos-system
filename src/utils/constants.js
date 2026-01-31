export const ROLES = {
  ADMIN: 'admin',
  SHOPKEEPER: 'shopkeeper',
  CASHIER: 'cashier'
};

export const PERMISSIONS = {
  VIEW_DASHBOARD: 'view_dashboard',
  MANAGE_PRODUCTS: 'manage_products',
  PROCESS_SALES: 'process_sales',
  VIEW_SALES: 'view_sales',
  MANAGE_CUSTOMERS: 'manage_customers',
  MANAGE_SUPPLIERS: 'manage_suppliers',
  VIEW_INVENTORY: 'view_inventory',
  VIEW_REPORTS: 'view_reports',
  MANAGE_SETTINGS: 'manage_settings',
  MANAGE_USERS: 'manage_users',
  SYNC_DATA: 'sync_data'
};

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_PRODUCTS,
    PERMISSIONS.PROCESS_SALES,
    PERMISSIONS.VIEW_SALES,
    PERMISSIONS.MANAGE_CUSTOMERS,
    PERMISSIONS.MANAGE_SUPPLIERS,
    PERMISSIONS.VIEW_INVENTORY,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.MANAGE_SETTINGS,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.SYNC_DATA
  ],
  [ROLES.SHOPKEEPER]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_PRODUCTS,
    PERMISSIONS.PROCESS_SALES,
    PERMISSIONS.VIEW_SALES,
    PERMISSIONS.MANAGE_CUSTOMERS,
    PERMISSIONS.MANAGE_SUPPLIERS,
    PERMISSIONS.VIEW_INVENTORY,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.SYNC_DATA
  ],
  [ROLES.CASHIER]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.PROCESS_SALES,
    PERMISSIONS.VIEW_SALES,
    PERMISSIONS.MANAGE_CUSTOMERS
  ]
};

export const LANGUAGES = {
  AR: 'ar',
  EN: 'en'
};

export const PAYMENT_METHODS = {
  CASH: 'نقدي',
  CARD: 'بطاقة',
  CREDIT: 'آجل',
  BANK_TRANSFER: 'تحويل بنكي'
};

export const SALE_STATUS = {
  PAID: 'مدفوع',
  CREDIT: 'آجل',
  PARTIAL: 'جزئي'
};

export const PROFIT_TYPES = {
  FIXED: 'fixed',
  PERCENTAGE: 'percentage',
  SPECIFIC: 'specific'
};

export const MOVEMENT_TYPES = {
  SALE: 'sale',
  PURCHASE: 'purchase',
  ADJUSTMENT: 'adjustment'
};

export const DEFAULT_SETTINGS = {
  storeName: 'متجر نقاط البيع',
  currency: 'ريال',
  taxRate: 0,
  defaultProfitPercentage: 30,
  loyaltyPointsRate: 1,
  syncInterval: 60, // minutes
  receiptHeader: 'متجر نقاط البيع',
  receiptFooter: 'شكراً لتسوقكم معنا'
};

export const SYNC_STATUS = {
  IDLE: 'idle',
  SYNCING: 'syncing',
  SUCCESS: 'success',
  ERROR: 'error',
  PENDING: 'pending'
};