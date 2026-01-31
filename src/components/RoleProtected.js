import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { styles } from '../utils/styles';

const RoleProtected = ({
    children,
    requiredRole,
    requiredPermission,
    requiredAnyPermission,
    redirectTo = '/login'
}) => {
    const {
        isAuthenticated,
        loading,  // Add this
        userData,
        hasPermission,
        hasAnyPermission
    } = useAuth();
    const { t } = useLanguage();

    // Add loading check FIRST
    if (loading) {
        return (
            <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
                <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
                <p>جاري التحقق من الصلاحيات...</p>
            </div>
        );
    }

    // Check if user is authenticated
    if (!isAuthenticated) {
        console.log('RoleProtected: Not authenticated, redirecting to login');
        return <Navigate to={redirectTo} />;
    }

    // Check required role
    if (requiredRole && userData?.role !== requiredRole) {
        console.log(`RoleProtected: Role check failed. Required: ${requiredRole}, User has: ${userData?.role}`);
        return (
            <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
                <div style={{ ...styles.card, maxWidth: '500px', margin: '0 auto' }}>
                    <h2 style={{ color: '#e74c3c' }}>⛔ صلاحية مرفوضة</h2>
                    <p>ليس لديك الصلاحية الكافية للوصول إلى هذه الصفحة.</p>
                    <p style={{ ...styles.textMuted, ...styles.mt2 }}>
                        المطلوب: {requiredRole} - لديك: {userData?.role}
                    </p>
                    <button
                        onClick={() => window.history.back()}
                        style={{ ...styles.button, ...styles.mt3 }}
                    >
                        العودة
                    </button>
                </div>
            </div>
        );
    }

    // Check required permission
    if (requiredPermission && !hasPermission(requiredPermission)) {
        console.log(`RoleProtected: Permission check failed. Required: ${requiredPermission}`);
        return (
            <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
                <div style={{ ...styles.card, maxWidth: '500px', margin: '0 auto' }}>
                    <h2 style={{ color: '#e74c3c' }}>⛔ صلاحية مرفوضة</h2>
                    <p>ليس لديك الإذن المطلوب للوصول إلى هذه الصفحة.</p>
                    <p style={{ ...styles.textMuted, ...styles.mt2 }}>
                        المطلوب: {requiredPermission}
                    </p>
                    <button
                        onClick={() => window.history.back()}
                        style={{ ...styles.button, ...styles.mt3 }}
                    >
                        العودة
                    </button>
                </div>
            </div>
        );
    }

    // Check any of required permissions
    if (requiredAnyPermission && !hasAnyPermission(requiredAnyPermission)) {
        console.log(`RoleProtected: Any permission check failed. Required any of:`, requiredAnyPermission);
        return (
            <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
                <div style={{ ...styles.card, maxWidth: '500px', margin: '0 auto' }}>
                    <h2 style={{ color: '#e74c3c' }}>⛔ صلاحية مرفوضة</h2>
                    <p>ليس لديك أي من الأذونات المطلوبة للوصول إلى هذه الصفحة.</p>
                    <p style={{ ...styles.textMuted, ...styles.mt2 }}>
                        المطلوب أحد: {requiredAnyPermission.join(', ')}
                    </p>
                    <button
                        onClick={() => window.history.back()}
                        style={{ ...styles.button, ...styles.mt3 }}
                    >
                        العودة
                    </button>
                </div>
            </div>
        );
    }

    console.log('RoleProtected: All checks passed');
    // All checks passed, render children
    return children;
};

export default RoleProtected;