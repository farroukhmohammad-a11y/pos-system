import React, { createContext, useState, useContext, useEffect } from 'react';

const OfflineContext = createContext();

export const useOffline = () => {
    const context = useContext(OfflineContext);
    if (!context) {
        throw new Error('useOffline must be used within an OfflineProvider');
    }
    return context;
};

export const OfflineProvider = ({ children }) => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [isSyncing, setIsSyncing] = useState(false);
    const [lastSync, setLastSync] = useState(null);
    const [syncError, setSyncError] = useState(null);
    const [pendingSyncs, setPendingSyncs] = useState(0);

    // Check online status
    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            console.log('Connection restored');
        };

        const handleOffline = () => {
            setIsOnline(false);
            console.log('Connection lost');
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Manual sync
    const manualSync = async () => {
        if (!isOnline) {
            setSyncError('لا يوجد اتصال بالإنترنت');
            return { success: false, message: 'لا يوجد اتصال بالإنترنت' };
        }

        if (isSyncing) {
            return { success: false, message: 'جاري المزامنة بالفعل' };
        }

        setIsSyncing(true);
        setSyncError(null);

        try {
            // Simulate sync delay
            await new Promise(resolve => setTimeout(resolve, 2000));

            const result = {
                success: true,
                message: 'تمت المزامنة بنجاح',
                timestamp: new Date().toISOString()
            };

            setLastSync(new Date().toISOString());
            localStorage.setItem('lastSyncTime', new Date().toISOString());
            setPendingSyncs(0);

            return result;

        } catch (error) {
            setSyncError(error.message);
            return { success: false, message: error.message };
        } finally {
            setIsSyncing(false);
        }
    };

    // Get sync status
    const getSyncStatus = () => {
        return {
            isOnline,
            isSyncing,
            lastSync,
            syncError,
            pendingSyncs
        };
    };

    // Clear sync error
    const clearSyncError = () => {
        setSyncError(null);
    };

    // Update sync interval
    const updateSyncInterval = (minutes) => {
        console.log(`Sync interval updated to ${minutes} minutes`);
        return true;
    };

    const value = {
        isOnline,
        isSyncing,
        lastSync,
        syncError,
        pendingSyncs,
        manualSync,
        getSyncStatus,
        clearSyncError,
        updateSyncInterval
    };

    return (
        <OfflineContext.Provider value={value}>
            {children}
        </OfflineContext.Provider>
    );
};