import React, { useState } from 'react';
import { useOffline } from '../contexts/OfflineContext';
import { useLanguage } from '../contexts/LanguageContext';
import { styles } from '../utils/styles';

const SyncStatus = ({ showDetails = false }) => {
  const { 
    isSyncing, 
    manualSync, 
    getSyncStatus,
    pendingSyncs,
    syncError 
  } = useOffline();
  
  const { t, formatNumber } = useLanguage();
  const [showModal, setShowModal] = useState(false);
  const [syncResult, setSyncResult] = useState(null);

  const handleManualSync = async () => {
    if (isSyncing) return;
    
    const result = await manualSync();
    setSyncResult(result);
    
    if (result.success) {
      setTimeout(() => setSyncResult(null), 3000);
    }
  };

  const status = getSyncStatus();
  
  const syncButtonStyle = {
    ...styles.button,
    backgroundColor: isSyncing ? '#f39c12' : '#3498db',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    opacity: isSyncing ? 0.7 : 1,
    cursor: isSyncing ? 'not-allowed' : 'pointer'
  };
  
  const spinnerStyle = {
    ...styles.spinner,
    width: '16px',
    height: '16px',
    borderWidth: '2px'
  };
  
  const modalStyle = {
    ...styles.modalOverlay,
    display: showModal ? 'flex' : 'none'
  };
  
  const modalContentStyle = {
    ...styles.modalContent,
    maxWidth: '600px'
  };
  
  const statsGridStyle = {
    ...styles.grid,
    ...styles.grid3,
    marginTop: '20px'
  };
  
  const statCardStyle = {
    backgroundColor: '#f8f9fa',
    padding: '15px',
    borderRadius: '8px',
    textAlign: 'center',
    border: '1px solid #e9ecef'
  };
  
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button 
          onClick={handleManualSync}
          style={syncButtonStyle}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <>
              <div style={spinnerStyle}></div>
              <span>{t('loading')}</span>
            </>
          ) : (
            <>
              <span>🔄</span>
              <span>{pendingSyncs > 0 ? `مزامنة (${pendingSyncs})` : 'مزامنة'}</span>
            </>
          )}
        </button>
        
        {showDetails && (
          <button 
            onClick={() => setShowModal(true)}
            style={{ ...styles.button, backgroundColor: '#6c757d' }}
          >
            التفاصيل
          </button>
        )}
        
        {syncResult && (
          <div style={{
            padding: '5px 10px',
            borderRadius: '4px',
            backgroundColor: syncResult.success ? '#d4edda' : '#f8d7da',
            color: syncResult.success ? '#155724' : '#721c24',
            border: `1px solid ${syncResult.success ? '#c3e6cb' : '#f5c6cb'}`,
            fontSize: '12px'
          }}>
            {syncResult.success ? '✓ تمت المزامنة' : '✗ فشلت المزامنة'}
          </div>
        )}
        
        {syncError && (
          <div style={{
            padding: '5px 10px',
            borderRadius: '4px',
            backgroundColor: '#f8d7da',
            color: '#721c24',
            border: '1px solid #f5c6cb',
            fontSize: '12px'
          }}>
            {syncError}
          </div>
        )}
      </div>
      
      {/* Sync Details Modal */}
      {showModal && (
        <div style={modalStyle} onClick={() => setShowModal(false)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>حالة المزامنة</h2>
              <button 
                onClick={() => setShowModal(false)}
                style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>
            
            <div style={statsGridStyle}>
              <div style={statCardStyle}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: status.isOnline ? '#27ae60' : '#e74c3c' }}>
                  {status.isOnline ? 'متصل' : 'غير متصل'}
                </div>
                <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
                  حالة الاتصال
                </div>
              </div>
              
              <div style={statCardStyle}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#3498db' }}>
                  {formatNumber(pendingSyncs)}
                </div>
                <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
                  عمليات معلقة
                </div>
              </div>
              
              <div style={statCardStyle}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: isSyncing ? '#f39c12' : '#27ae60' }}>
                  {isSyncing ? 'جاري...' : 'جاهز'}
                </div>
                <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
                  حالة المزامنة
                </div>
              </div>
            </div>
            
            <div style={{ marginTop: '20px' }}>
              <h3>تفاصيل المزامنة</h3>
              <div style={{
                backgroundColor: '#f8f9fa',
                padding: '15px',
                borderRadius: '8px',
                fontSize: '14px'
              }}>
                <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '10px' }}>
                  <span>آخر مزامنة ناجحة:</span>
                  <span style={{ fontWeight: 'bold' }}>
                    {status.lastSuccess ? new Date(status.lastSuccess).toLocaleString('ar-SA') : 'لا يوجد'}
                  </span>
                </div>
                
                <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '10px' }}>
                  <span>آخر خطأ:</span>
                  <span style={{ fontWeight: 'bold', color: '#e74c3c' }}>
                    {status.lastError ? new Date(status.lastError.time).toLocaleString('ar-SA') : 'لا يوجد'}
                  </span>
                </div>
                
                <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                  <span>الفاصل الزمني:</span>
                  <span style={{ fontWeight: 'bold' }}>
                    كل 60 دقيقة
                  </span>
                </div>
              </div>
            </div>
            
            <div style={{ marginTop: '20px' }}>
              <h3>الإجراءات</h3>
              <div style={{ ...styles.flex, gap: '10px' }}>
                <button 
                  onClick={handleManualSync}
                  style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
                  disabled={isSyncing}
                >
                  {isSyncing ? 'جاري المزامنة...' : 'مزامنة يدوية'}
                </button>
                
                <button 
                  onClick={() => {
                    // Force sync all collections
                    const collections = ['products', 'sales', 'customers', 'suppliers'];
                    collections.forEach(col => {
                      console.log(`Syncing ${col}`);
                    });
                  }}
                  style={{ ...styles.button, ...styles.buttonWarning, flex: 1 }}
                  disabled={isSyncing}
                >
                  مزامنة كل البيانات
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SyncStatus;