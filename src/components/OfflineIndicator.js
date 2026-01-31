import React from 'react';
import { useOffline } from '../contexts/OfflineContext';
import { styles } from '../utils/styles';

const OfflineIndicator = () => {
  const { isOnline, pendingSyncs, lastSync } = useOffline();
  
  const containerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '14px',
    fontWeight: 'bold',
    backgroundColor: isOnline ? '#d5f4e6' : '#fdeaea',
    color: isOnline ? '#27ae60' : '#e74c3c',
    border: `1px solid ${isOnline ? '#27ae60' : '#e74c3c'}`
  };
  
  const dotStyle = {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: isOnline ? '#27ae60' : '#e74c3c',
    animation: isOnline ? 'none' : 'pulse 1.5s infinite'
  };
  
  const pulseAnimation = `
    @keyframes pulse {
      0% { opacity: 1; }
      50% { opacity: 0.5; }
      100% { opacity: 1; }
    }
  `;
  
  const getStatusText = () => {
    if (!isOnline) return 'غير متصل';
    if (pendingSyncs > 0) return `متصل (${pendingSyncs} معلق)`;
    return 'متصل';
  };
  
  const formatLastSync = () => {
    if (!lastSync) return 'لم تتم المزامنة';
    
    const now = new Date();
    const syncTime = new Date(lastSync);
    const diffMinutes = Math.floor((now - syncTime) / (1000 * 60));
    
    if (diffMinutes < 1) return 'الآن';
    if (diffMinutes < 60) return `قبل ${diffMinutes} دقيقة`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `قبل ${diffHours} ساعة`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `قبل ${diffDays} يوم`;
  };
  
  return (
    <>
      <style>{pulseAnimation}</style>
      <div style={containerStyle}>
        <div style={dotStyle}></div>
        <span>{getStatusText()}</span>
        {isOnline && lastSync && (
          <span style={{ fontSize: '12px', opacity: 0.8 }}>
            • {formatLastSync()}
          </span>
        )}
      </div>
    </>
  );
};

export default OfflineIndicator;