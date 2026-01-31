import { openDB } from 'idb';

const DB_NAME = 'pos-offline-db';
const DB_VERSION = 1;

// Initialize IndexedDB
export const initDB = async () => {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Create object stores for each collection
      
      // Suppliers store
      if (!db.objectStoreNames.contains('suppliers')) {
        const suppliersStore = db.createObjectStore('suppliers', { keyPath: 'supplierId' });
        suppliersStore.createIndex('name', 'name', { unique: false });
        suppliersStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // Products store
      if (!db.objectStoreNames.contains('products')) {
        const productsStore = db.createObjectStore('products', { keyPath: 'productId' });
        productsStore.createIndex('name', 'name', { unique: false });
        productsStore.createIndex('upc', 'upc', { unique: true });
        productsStore.createIndex('sku', 'sku', { unique: true });
        productsStore.createIndex('category', 'category', { unique: false });
        productsStore.createIndex('supplierId', 'supplierId', { unique: false });
        productsStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // Customers store
      if (!db.objectStoreNames.contains('customers')) {
        const customersStore = db.createObjectStore('customers', { keyPath: 'customerId' });
        customersStore.createIndex('name', 'name', { unique: false });
        customersStore.createIndex('phone', 'phone', { unique: false });
        customersStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // Sales store
      if (!db.objectStoreNames.contains('sales')) {
        const salesStore = db.createObjectStore('sales', { keyPath: 'saleId' });
        salesStore.createIndex('saleNumber', 'saleNumber', { unique: true });
        salesStore.createIndex('customerId', 'customerId', { unique: false });
        salesStore.createIndex('cashierId', 'cashierId', { unique: false });
        salesStore.createIndex('status', 'status', { unique: false });
        salesStore.createIndex('offline', 'offline', { unique: false });
        salesStore.createIndex('synced', 'synced', { unique: false });
        salesStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // Movements store
      if (!db.objectStoreNames.contains('movements')) {
        const movementsStore = db.createObjectStore('movements', { keyPath: 'movementId' });
        movementsStore.createIndex('productId', 'productId', { unique: false });
        movementsStore.createIndex('type', 'type', { unique: false });
        movementsStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
      
      // Payments store
      if (!db.objectStoreNames.contains('payments')) {
        const paymentsStore = db.createObjectStore('payments', { keyPath: 'paymentId' });
        paymentsStore.createIndex('type', 'type', { unique: false });
        paymentsStore.createIndex('targetId', 'targetId', { unique: false });
        paymentsStore.createIndex('date', 'date', { unique: false });
        paymentsStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // Users store
      if (!db.objectStoreNames.contains('users')) {
        const usersStore = db.createObjectStore('users', { keyPath: 'userId' });
        usersStore.createIndex('email', 'email', { unique: true });
        usersStore.createIndex('role', 'role', { unique: false });
        usersStore.createIndex('storeId', 'storeId', { unique: false });
        usersStore.createIndex('isActive', 'isActive', { unique: false });
      }
      
      // Settings store
      if (!db.objectStoreNames.contains('settings')) {
        const settingsStore = db.createObjectStore('settings', { keyPath: 'storeId' });
        settingsStore.createIndex('storeName', 'storeName', { unique: false });
      }
      
      // Sync queue store
      if (!db.objectStoreNames.contains('syncQueue')) {
        const syncQueueStore = db.createObjectStore('syncQueue', { keyPath: 'id' });
        syncQueueStore.createIndex('collection', 'collection', { unique: false });
        syncQueueStore.createIndex('operation', 'operation', { unique: false });
        syncQueueStore.createIndex('status', 'status', { unique: false });
        syncQueueStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    }
  });
};

// Generic CRUD operations
export const addItem = async (collection, data) => {
  const db = await initDB();
  const tx = db.transaction(collection, 'readwrite');
  const store = tx.objectStore(collection);
  
  // Add offline flag
  const itemWithOfflineFlag = {
    ...data,
    offline: true,
    synced: false,
    localId: data.id || generateLocalId()
  };
  
  await store.add(itemWithOfflineFlag);
  await tx.done;
  
  // Add to sync queue
  await addToSyncQueue(collection, 'create', itemWithOfflineFlag);
  
  return itemWithOfflineFlag;
};

export const updateItem = async (collection, id, data) => {
  const db = await initDB();
  const tx = db.transaction(collection, 'readwrite');
  const store = tx.objectStore(collection);
  
  const existingItem = await store.get(id);
  if (!existingItem) throw new Error('Item not found');
  
  const updatedItem = {
    ...existingItem,
    ...data,
    offline: true,
    synced: false,
    updatedAt: new Date().toISOString()
  };
  
  await store.put(updatedItem);
  await tx.done;
  
  // Add to sync queue
  await addToSyncQueue(collection, 'update', updatedItem);
  
  return updatedItem;
};

export const deleteItem = async (collection, id) => {
  const db = await initDB();
  const tx = db.transaction(collection, 'readwrite');
  const store = tx.objectStore(collection);
  
  const item = await store.get(id);
  await store.delete(id);
  await tx.done;
  
  // Add to sync queue
  await addToSyncQueue(collection, 'delete', { id, ...item });
  
  return true;
};

export const getItem = async (collection, id) => {
  const db = await initDB();
  const tx = db.transaction(collection, 'readonly');
  const store = tx.objectStore(collection);
  return await store.get(id);
};

export const getAllItems = async (collection) => {
  const db = await initDB();
  const tx = db.transaction(collection, 'readonly');
  const store = tx.objectStore(collection);
  return await store.getAll();
};

export const getItemsByIndex = async (collection, indexName, value) => {
  const db = await initDB();
  const tx = db.transaction(collection, 'readonly');
  const store = tx.objectStore(collection);
  const index = store.index(indexName);
  return await index.getAll(value);
};

// Sync queue operations
export const addToSyncQueue = async (collection, operation, data) => {
  const db = await initDB();
  const tx = db.transaction('syncQueue', 'readwrite');
  const store = tx.objectStore('syncQueue');
  
  const syncItem = {
    id: generateLocalId(),
    collection,
    operation,
    data,
    status: 'pending',
    timestamp: new Date().toISOString(),
    retries: 0
  };
  
  await store.add(syncItem);
  await tx.done;
  
  return syncItem;
};

export const getPendingSyncItems = async () => {
  const db = await initDB();
  const tx = db.transaction('syncQueue', 'readonly');
  const store = tx.objectStore('syncQueue');
  const index = store.index('status');
  return await index.getAll('pending');
};

export const updateSyncItemStatus = async (id, status, error = null) => {
  const db = await initDB();
  const tx = db.transaction('syncQueue', 'readwrite');
  const store = tx.objectStore('syncQueue');
  
  const item = await store.get(id);
  if (!item) throw new Error('Sync item not found');
  
  const updatedItem = {
    ...item,
    status,
    error,
    updatedAt: new Date().toISOString(),
    retries: item.retries + 1
  };
  
  await store.put(updatedItem);
  await tx.done;
  
  return updatedItem;
};

export const removeSyncedItems = async () => {
  const db = await initDB();
  const tx = db.transaction('syncQueue', 'readwrite');
  const store = tx.objectStore('syncQueue');
  const index = store.index('status');
  
  const syncedItems = await index.getAll('synced');
  
  for (const item of syncedItems) {
    await store.delete(item.id);
  }
  
  await tx.done;
  
  return syncedItems.length;
};

// Helper functions
const generateLocalId = () => {
  return `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Clear all data (for testing/debugging)
export const clearAllData = async () => {
  const db = await initDB();
  const collections = [
    'suppliers', 'products', 'customers', 'sales',
    'movements', 'payments', 'users', 'settings', 'syncQueue'
  ];
  
  for (const collection of collections) {
    const tx = db.transaction(collection, 'readwrite');
    const store = tx.objectStore(collection);
    await store.clear();
    await tx.done;
  }
  
  return true;
};

// Get offline stats
export const getOfflineStats = async () => {
  const pendingItems = await getPendingSyncItems();
  const db = await initDB();
  
  const stats = {
    pendingSync: pendingItems.length,
    lastSync: localStorage.getItem('lastSyncTime') || 'Never',
    totalProducts: await countItems('products'),
    totalSales: await countItems('sales'),
    totalCustomers: await countItems('customers'),
    dbSize: await estimateDBSize(db)
  };
  
  return stats;
};

const countItems = async (collection) => {
  try {
    const items = await getAllItems(collection);
    return items.length;
  } catch (error) {
    return 0;
  }
};

const estimateDBSize = async (db) => {
  let totalSize = 0;
  const collections = db.objectStoreNames;
  
  for (const collection of collections) {
    const tx = db.transaction(collection, 'readonly');
    const store = tx.objectStore(collection);
    const count = await store.count();
    
    // Rough estimate: assume 1KB per record
    totalSize += count * 1024;
  }
  
  return formatBytes(totalSize);
};

const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};