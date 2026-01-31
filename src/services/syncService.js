import { db, collections } from './firebase';
import { 
  addToSyncQueue, 
  getPendingSyncItems, 
  updateSyncItemStatus, 
  removeSyncedItems,
  updateItem,
  getAllItems
} from './offlineDB';
import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  getDocs,
  writeBatch,
  serverTimestamp 
} from 'firebase/firestore';

class SyncService {
  constructor() {
    this.isSyncing = false;
    this.syncInterval = null;
    this.lastSyncTime = null;
    this.maxRetries = 3;
  }

  // Initialize sync service with interval
  init(intervalMinutes = 60) {
    // Clear any existing interval
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    // Set up auto-sync interval
    this.syncInterval = setInterval(() => {
      this.syncAll();
    }, intervalMinutes * 60 * 1000);

    // Initial sync
    this.syncAll();

    // Listen for online/offline events
    window.addEventListener('online', () => {
      console.log('Online - starting sync');
      this.syncAll();
    });

    window.addEventListener('offline', () => {
      console.log('Offline - pausing sync');
    });

    return this;
  }

  // Stop sync service
  stop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  // Manual sync trigger
  async manualSync() {
    return await this.syncAll(true);
  }

  // Main sync function
  async syncAll(manual = false) {
    if (this.isSyncing) {
      console.log('Sync already in progress');
      return { success: false, message: 'Sync already in progress' };
    }

    if (!navigator.onLine) {
      console.log('No internet connection - cannot sync');
      return { success: false, message: 'No internet connection' };
    }

    try {
      this.isSyncing = true;
      
      // Step 1: Push local changes to Firebase
      const pushResult = await this.pushLocalChanges();
      
      // Step 2: Pull changes from Firebase
      const pullResult = await this.pullRemoteChanges();
      
      // Step 3: Clean up synced items
      await removeSyncedItems();
      
      this.lastSyncTime = new Date().toISOString();
      localStorage.setItem('lastSyncTime', this.lastSyncTime);
      
      const result = {
        success: true,
        message: manual ? 'Manual sync completed' : 'Auto-sync completed',
        pushed: pushResult,
        pulled: pullResult,
        timestamp: this.lastSyncTime
      };
      
      console.log('Sync completed:', result);
      
      // Dispatch sync complete event
      window.dispatchEvent(new CustomEvent('syncComplete', { detail: result }));
      
      return result;
      
    } catch (error) {
      console.error('Sync error:', error);
      
      const result = {
        success: false,
        message: error.message,
        timestamp: new Date().toISOString()
      };
      
      window.dispatchEvent(new CustomEvent('syncError', { detail: result }));
      
      return result;
      
    } finally {
      this.isSyncing = false;
    }
  }

  // Push local changes to Firebase
  async pushLocalChanges() {
    const pendingItems = await getPendingSyncItems();
    const results = {
      success: 0,
      failed: 0,
      skipped: 0
    };

    for (const syncItem of pendingItems) {
      try {
        if (syncItem.retries >= this.maxRetries) {
          console.log(`Skipping item ${syncItem.id} - max retries exceeded`);
          await updateSyncItemStatus(syncItem.id, 'failed', 'Max retries exceeded');
          results.skipped++;
          continue;
        }

        const { collection: collectionName, operation, data } = syncItem;
        
        switch (operation) {
          case 'create':
            await this.createInFirebase(collectionName, data);
            break;
          case 'update':
            await this.updateInFirebase(collectionName, data);
            break;
          case 'delete':
            await this.deleteInFirebase(collectionName, data.id);
            break;
        }

        // Update sync status
        await updateSyncItemStatus(syncItem.id, 'synced');
        results.success++;
        
      } catch (error) {
        console.error(`Error syncing item ${syncItem.id}:`, error);
        await updateSyncItemStatus(syncItem.id, 'pending', error.message);
        results.failed++;
      }
    }

    return results;
  }

  // Pull changes from Firebase
  async pullRemoteChanges() {
    const results = {
      fetched: 0,
      updated: 0,
      errors: 0
    };

    try {
      // Get last sync time from localStorage
      const lastSync = localStorage.getItem('lastSyncTime');
      
      // For each collection, get latest data
      for (const [key, collectionName] of Object.entries(collections)) {
        try {
          const remoteData = await this.fetchCollectionFromFirebase(collectionName, lastSync);
          await this.updateLocalData(collectionName, remoteData);
          results.fetched += remoteData.length;
        } catch (error) {
          console.error(`Error fetching ${collectionName}:`, error);
          results.errors++;
        }
      }
      
      return results;
      
    } catch (error) {
      console.error('Error pulling remote changes:', error);
      throw error;
    }
  }

  // Firebase operations
  async createInFirebase(collectionName, data) {
    const docRef = doc(collection(db, collectionName), data.id || data[`${collectionName.slice(0, -1)}Id`]);
    const firebaseData = {
      ...data,
      offline: false,
      synced: true,
      updatedAt: serverTimestamp()
    };
    
    // Remove local-only fields
    delete firebaseData.localId;
    
    await setDoc(docRef, firebaseData);
  }

  async updateInFirebase(collectionName, data) {
    const docRef = doc(collection(db, collectionName), data.id || data[`${collectionName.slice(0, -1)}Id`]);
    const updateData = {
      ...data,
      offline: false,
      synced: true,
      updatedAt: serverTimestamp()
    };
    
    // Remove local-only fields
    delete updateData.localId;
    
    await updateDoc(docRef, updateData);
  }

  async deleteInFirebase(collectionName, id) {
    const docRef = doc(collection(db, collectionName), id);
    await deleteDoc(docRef);
  }

  async fetchCollectionFromFirebase(collectionName, since = null) {
    const querySnapshot = await getDocs(collection(db, collectionName));
    const data = [];
    
    querySnapshot.forEach((doc) => {
      data.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return data;
  }

  async updateLocalData(collectionName, remoteData) {
    const localData = await getAllItems(collectionName);
    const localMap = new Map(localData.map(item => [item.id, item]));
    
    for (const remoteItem of remoteData) {
      const localItem = localMap.get(remoteItem.id);
      
      if (!localItem) {
        // New item from remote
        await addItem(collectionName, {
          ...remoteItem,
          offline: false,
          synced: true
        });
      } else if (this.shouldUpdateLocal(localItem, remoteItem)) {
        // Update local with remote (last write wins)
        await updateItem(collectionName, remoteItem.id, {
          ...remoteItem,
          offline: false,
          synced: true
        });
      }
    }
  }

  shouldUpdateLocal(localItem, remoteItem) {
    // Simple conflict resolution: last write wins
    const localUpdated = new Date(localItem.updatedAt || localItem.createdAt);
    const remoteUpdated = new Date(remoteItem.updatedAt || remoteItem.createdAt);
    
    return remoteUpdated > localUpdated;
  }

  // Get sync status
  getStatus() {
    return {
      isSyncing: this.isSyncing,
      lastSyncTime: this.lastSyncTime,
      isOnline: navigator.onLine,
      interval: this.syncInterval ? 'active' : 'inactive'
    };
  }

  // Force sync for specific collection
  async forceSyncCollection(collectionName) {
    try {
      const remoteData = await this.fetchCollectionFromFirebase(collectionName);
      await this.updateLocalData(collectionName, remoteData);
      
      return {
        success: true,
        message: `Collection ${collectionName} synced`,
        count: remoteData.length
      };
    } catch (error) {
      return {
        success: false,
        message: error.message
      };
    }
  }
}

// Export singleton instance
export const syncService = new SyncService();

// Helper functions for offlineDB
async function addItem(collection, data) {
  // This is a simplified version - use the actual offlineDB implementation
  const db = await openDB('pos-offline-db', 1);
  const tx = db.transaction(collection, 'readwrite');
  const store = tx.objectStore(collection);
  await store.put(data);
  await tx.done;
}

async function updateItem(collection, id, data) {
  const db = await openDB('pos-offline-db', 1);
  const tx = db.transaction(collection, 'readwrite');
  const store = tx.objectStore(collection);
  await store.put(data);
  await tx.done;
}

// Import openDB from idb
import { openDB } from 'idb';