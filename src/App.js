import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { OfflineProvider } from './contexts/OfflineContext';
import { styles } from './utils/styles';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Products from './pages/Products';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Sales from './pages/Sales';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import AdminPanel from './pages/AdminPanel';
import TempAdminCreator from './pages/TempAdminCreator'; // Make sure this is imported

// Components
import RoleProtected from './components/RoleProtected';
import OfflineIndicator from './components/OfflineIndicator';
import SyncStatus from './components/SyncStatus';
import LanguageToggle from './components/LanguageToggle';

// Import hooks ONCE at the top
import { useAuth } from './contexts/AuthContext';
import { useLanguage } from './contexts/LanguageContext';

// Layout Component
const Layout = ({ children }) => {
    const { isAuthenticated, userData, logout } = useAuth();
    const { t } = useLanguage();

    if (!isAuthenticated) {
        return children;
    }

    const headerStyle = {
        ...styles.header,
        flexDirection: 'column',
        gap: '15px'
    };

    const topBarStyle = {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%'
    };

    const userInfoStyle = {
        display: 'flex',
        alignItems: 'center',
        gap: '15px'
    };

    const navStyle = {
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        width: '100%',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        paddingTop: '15px'
    };

    const navButtonStyle = {
        ...styles.button,
        backgroundColor: 'transparent',
        border: '1px solid rgba(255,255,255,0.3)',
        padding: '8px 15px'
    };

    return (
        <div style={styles.container}>
            <header style={headerStyle}>
                <div style={topBarStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <h1 style={{ margin: 0 }}>🏪 {t('dashboard')}</h1>
                        <OfflineIndicator />
                    </div>

                    <div style={userInfoStyle}>
                        <SyncStatus showDetails={false} />
                        <LanguageToggle />
                        <div style={{
                            backgroundColor: 'rgba(255,255,255,0.1)',
                            padding: '5px 15px',
                            borderRadius: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}>
                            <span style={{ fontWeight: 'bold' }}>{userData?.name}</span>
                            <span style={{
                                backgroundColor: userData?.role === 'admin' ? '#e74c3c' :
                                    userData?.role === 'shopkeeper' ? '#f39c12' : '#3498db',
                                color: 'white',
                                padding: '2px 8px',
                                borderRadius: '10px',
                                fontSize: '12px'
                            }}>
                                {userData?.role === 'admin' ? 'مسؤول' :
                                    userData?.role === 'shopkeeper' ? 'صاحب متجر' : 'كاشير'}
                            </span>
                        </div>
                        <button
                            onClick={logout}
                            style={{ ...styles.button, ...styles.buttonDanger, padding: '8px 15px' }}
                        >
                            {t('logout')}
                        </button>
                    </div>
                </div>

                <nav style={navStyle}>
                    <a href="/dashboard" style={navButtonStyle}>{t('dashboard')}</a>
                    <a href="/pos" style={navButtonStyle}>{t('pos')}</a>
                    <a href="/products" style={navButtonStyle}>{t('products')}</a>
                    <a href="/customers" style={navButtonStyle}>{t('customers')}</a>
                    <a href="/sales" style={navButtonStyle}>{t('sales')}</a>
                    {userData?.role !== 'cashier' && (
                        <>
                            <a href="/inventory" style={navButtonStyle}>{t('inventory')}</a>
                            <a href="/reports" style={navButtonStyle}>{t('reports')}</a>
                            <a href="/settings" style={navButtonStyle}>{t('settings')}</a>
                        </>
                    )}
                    {userData?.role === 'admin' && (
                        <a href="/admin" style={navButtonStyle}>{t('admin')}</a>
                    )}
                </nav>
            </header>

            <main style={{ padding: '20px 0' }}>
                {children}
            </main>

            <footer style={{
                marginTop: '30px',
                padding: '20px',
                backgroundColor: '#ecf0f1',
                borderRadius: '10px',
                textAlign: 'center',
                fontSize: '14px',
                color: '#7f8c8d'
            }}>
                <div style={{ ...styles.flex, ...styles.justifyCenter, ...styles.alignCenter, gap: '20px', marginBottom: '10px' }}>
                    <SyncStatus showDetails={true} />
                </div>
                <p>نظام نقاط البيع © {new Date().getFullYear()} - يعمل 100% دون إنترنت مع مزامنة تلقائية</p>
                <p style={{ fontSize: '12px', marginTop: '5px' }}>
                    الإصدار 1.0.0 | آخر تحديث: {new Date().toLocaleDateString('ar-SA')}
                </p>
            </footer>
        </div>
    );
};

function App() {
    return (
        <Router>
            <LanguageProvider>
                <OfflineProvider>
                    <AuthProvider>
                        <Routes>
                            {/* Public Route */}
                            <Route path="/login" element={<Login />} />

                            {/* TEMPORARY: Admin Creator Page (no protection) */}
                            <Route path="/temp-admin-creator" element={<TempAdminCreator />} />

                            {/* Protected Routes */}
                            <Route path="/dashboard" element={
                                <RoleProtected requiredPermission="view_dashboard">
                                    <Layout>
                                        <Dashboard />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/pos" element={
                                <RoleProtected requiredPermission="process_sales">
                                    <Layout>
                                        <POS />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/products" element={
                                <RoleProtected requiredAnyPermission={['manage_products', 'view_inventory']}>
                                    <Layout>
                                        <Products />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/customers" element={
                                <RoleProtected requiredPermission="manage_customers">
                                    <Layout>
                                        <Customers />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/suppliers" element={
                                <RoleProtected requiredPermission="manage_suppliers">
                                    <Layout>
                                        <Suppliers />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/sales" element={
                                <RoleProtected requiredPermission="view_sales">
                                    <Layout>
                                        <Sales />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/inventory" element={
                                <RoleProtected requiredPermission="view_inventory">
                                    <Layout>
                                        <Inventory />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/reports" element={
                                <RoleProtected requiredPermission="view_reports">
                                    <Layout>
                                        <Reports />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/settings" element={
                                <RoleProtected requiredPermission="manage_settings">
                                    <Layout>
                                        <Settings />
                                    </Layout>
                                </RoleProtected>
                            } />

                            <Route path="/admin" element={
                                <RoleProtected requiredRole="admin">
                                    <Layout>
                                        <AdminPanel />
                                    </Layout>
                                </RoleProtected>
                            } />

                            {/* Default Route */}
                            <Route path="/" element={<Navigate to="/dashboard" />} />

                            {/* 404 Route */}
                            <Route path="*" element={
                                <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
                                    <h1>404 - الصفحة غير موجودة</h1>
                                    <p>الصفحة التي تبحث عنها غير موجودة.</p>
                                    <a href="/dashboard" style={styles.button}>العودة للرئيسية</a>
                                </div>
                            } />
                        </Routes>
                    </AuthProvider>
                </OfflineProvider>
            </LanguageProvider>
        </Router>
    );
}

export default App;