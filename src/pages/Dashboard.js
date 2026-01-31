import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllItems } from '../services/offlineDB';
import { formatNumber, formatCurrency, formatDate } from '../utils/helpers';
import { styles } from '../utils/styles';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalSales: 0,
    todaySales: 0,
    totalRevenue: 0,
    totalProducts: 0,
    lowStockItems: 0,
    totalCustomers: 0,
    pendingPayments: 0
  });
  
  const [recentSales, setRecentSales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const { t, formatNumber: formatNum, formatCurrency: formatCurr } = useLanguage();
  const { userData } = useAuth();

  useEffect(() => {
    loadDashboardData();
    
    // Refresh data every 5 minutes
    const interval = setInterval(loadDashboardData, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load all necessary data
      const [sales, products, customers] = await Promise.all([
        getAllItems('sales'),
        getAllItems('products'),
        getAllItems('customers')
      ]);
      
      // Calculate stats
      const today = new Date().toISOString().split('T')[0];
      const todaySalesData = sales.filter(sale => 
        sale.createdAt && sale.createdAt.startsWith(today)
      );
      
      const totalRevenue = sales.reduce((sum, sale) => sum + (sale.total || 0), 0);
      const todayRevenue = todaySalesData.reduce((sum, sale) => sum + (sale.total || 0), 0);
      
      const lowStockItems = products.filter(product => 
        (product.stock || 0) <= (product.minStock || 0)
      ).length;
      
      const pendingPayments = customers.reduce((sum, customer) => 
        sum + (customer.balance < 0 ? Math.abs(customer.balance) : 0), 0
      );
      
      // Get recent sales (last 10)
      const sortedSales = [...sales]
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 10);
      
      // Calculate top products
      const productSales = {};
      sales.forEach(sale => {
        if (sale.items && Array.isArray(sale.items)) {
          sale.items.forEach(item => {
            if (!productSales[item.productId]) {
              productSales[item.productId] = {
                name: item.name,
                quantity: 0,
                revenue: 0
              };
            }
            productSales[item.productId].quantity += item.quantity || 0;
            productSales[item.productId].revenue += (item.total || 0);
          });
        }
      });
      
      const topProductsList = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);
      
      setStats({
        totalSales: sales.length,
        todaySales: todaySalesData.length,
        totalRevenue,
        todayRevenue,
        totalProducts: products.length,
        lowStockItems,
        totalCustomers: customers.length,
        pendingPayments
      });
      
      setRecentSales(sortedSales);
      setTopProducts(topProductsList);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: t('totalSales'),
      value: formatNum(stats.totalSales),
      change: `${stats.todaySales} ${t('today')}`,
      icon: '💰',
      color: '#3498db'
    },
    {
      title: t('totalRevenue'),
      value: formatCurr(stats.totalRevenue),
      change: formatCurr(stats.todayRevenue) + ` ${t('today')}`,
      icon: '📈',
      color: '#27ae60'
    },
    {
      title: t('totalProducts'),
      value: formatNum(stats.totalProducts),
      change: `${stats.lowStockItems} ${t('lowStock')}`,
      icon: '📦',
      color: '#f39c12'
    },
    {
      title: t('totalCustomers'),
      value: formatNum(stats.totalCustomers),
      change: formatCurr(stats.pendingPayments) + ` ${t('pending')}`,
      icon: '👥',
      color: '#9b59b6'
    }
  ];

  const containerStyle = {
    ...styles.grid,
    gap: '20px'
  };

  const statsGridStyle = {
    ...styles.grid,
    ...styles.grid4,
    gap: '20px'
  };

  const statCardStyle = (color) => ({
    backgroundColor: 'white',
    borderRadius: '10px',
    padding: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    borderTop: `4px solid ${color}`,
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  });

  const statIconStyle = (color) => ({
    fontSize: '32px',
    backgroundColor: `${color}20`,
    width: '60px',
    height: '60px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  });

  const sectionStyle = {
    ...styles.card,
    marginTop: '20px'
  };

  const loadingStyle = {
    ...styles.container,
    ...styles.textCenter,
    ...styles.p4
  };

  if (loading) {
    return (
      <div style={loadingStyle}>
        <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
        <p>جاري تحميل بيانات لوحة التحكم...</p>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter }}>
        <h1 style={{ margin: 0 }}>{t('dashboard')}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={loadDashboardData}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 تحديث
          </button>
          <div style={{
            backgroundColor: '#ecf0f1',
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '14px'
          }}>
            {userData?.storeName || 'المتجر الرئيسي'}
          </div>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div style={statsGridStyle}>
        {statCards.map((stat, index) => (
          <div key={index} style={statCardStyle(stat.color)}>
            <div style={statIconStyle(stat.color)}>
              {stat.icon}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>
                {stat.title}
              </div>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2c3e50' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '12px', color: '#95a5a6', marginTop: '5px' }}>
                {stat.change}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {/* Recent Sales & Top Products */}
      <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
        {/* Recent Sales */}
        <div style={sectionStyle}>
          <h2 style={{ marginBottom: '20px' }}>{t('recentSales')}</h2>
          {recentSales.length === 0 ? (
            <p style={{ ...styles.textCenter, ...styles.textMuted, ...styles.p4 }}>
              لا توجد مبيعات حديثة
            </p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.tableHeader}>{t('saleNumber')}</th>
                  <th style={styles.tableHeader}>{t('date')}</th>
                  <th style={styles.tableHeader}>{t('total')}</th>
                  <th style={styles.tableHeader}>{t('status')}</th>
                </tr>
              </thead>
              <tbody>
                {recentSales.map((sale, index) => (
                  <tr key={index} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                    <td style={styles.tableCell}>
                      <a 
                        href={`/sales/${sale.saleId}`}
                        style={{ color: '#3498db', textDecoration: 'none' }}
                      >
                        {sale.saleNumber}
                      </a>
                    </td>
                    <td style={styles.tableCell}>
                      {sale.createdAt ? formatDate(sale.createdAt) : 'غير محدد'}
                    </td>
                    <td style={styles.tableCell}>
                      {formatCurr(sale.total || 0)}
                    </td>
                    <td style={styles.tableCell}>
                      <span style={{
                        ...styles.badge,
                        ...(sale.status === 'مدفوع' ? styles.badgeSuccess :
                            sale.status === 'آجل' ? styles.badgeWarning :
                            styles.badgeInfo)
                      }}>
                        {sale.status || 'غير محدد'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {recentSales.length > 0 && (
            <div style={{ textAlign: 'center', marginTop: '15px' }}>
              <a href="/sales" style={{ ...styles.button, padding: '8px 20px' }}>
                عرض جميع المبيعات
              </a>
            </div>
          )}
        </div>
        
        {/* Top Products */}
        <div style={sectionStyle}>
          <h2 style={{ marginBottom: '20px' }}>{t('topProducts')}</h2>
          {topProducts.length === 0 ? (
            <p style={{ ...styles.textCenter, ...styles.textMuted, ...styles.p4 }}>
              لا توجد بيانات للمنتجات
            </p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.tableHeader}>المنتج</th>
                  <th style={styles.tableHeader}>الكمية المباعة</th>
                  <th style={styles.tableHeader}>الإيرادات</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((product, index) => (
                  <tr key={index} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                    <td style={styles.tableCell}>
                      <div style={{ fontWeight: 'bold' }}>{product.name}</div>
                    </td>
                    <td style={styles.tableCell}>
                      {formatNum(product.quantity)}
                    </td>
                    <td style={styles.tableCell}>
                      {formatCurr(product.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {topProducts.length > 0 && (
            <div style={{ textAlign: 'center', marginTop: '15px' }}>
              <a href="/products" style={{ ...styles.button, padding: '8px 20px' }}>
                عرض جميع المنتجات
              </a>
            </div>
          )}
        </div>
      </div>
      
      {/* Quick Actions */}
      <div style={sectionStyle}>
        <h2 style={{ marginBottom: '20px' }}>إجراءات سريعة</h2>
        <div style={{ ...styles.grid, ...styles.grid4, gap: '15px' }}>
          <a href="/pos" style={{
            ...styles.button,
            ...styles.buttonPrimary,
            textAlign: 'center',
            textDecoration: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            padding: '20px'
          }}>
            <div style={{ fontSize: '32px' }}>💰</div>
            <div>بيع جديد</div>
          </a>
          
          <a href="/products/add" style={{
            ...styles.button,
            textAlign: 'center',
            textDecoration: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            padding: '20px'
          }}>
            <div style={{ fontSize: '32px' }}>📦</div>
            <div>إضافة منتج</div>
          </a>
          
          <a href="/customers/add" style={{
            ...styles.button,
            textAlign: 'center',
            textDecoration: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            padding: '20px'
          }}>
            <div style={{ fontSize: '32px' }}>👥</div>
            <div>إضافة عميل</div>
          </a>
          
          <a href="/reports" style={{
            ...styles.button,
            textAlign: 'center',
            textDecoration: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            padding: '20px'
          }}>
            <div style={{ fontSize: '32px' }}>📊</div>
            <div>التقارير</div>
          </a>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;