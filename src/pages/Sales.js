import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { getAllItems } from '../services/offlineDB';
import { formatNumber, formatCurrency, formatDate } from '../utils/helpers';
import { SALE_STATUS } from '../utils/constants';
import ReceiptPrinter from '../components/ReceiptPrinter';
import { styles } from '../utils/styles';

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [filteredSales, setFilteredSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSale, setSelectedSale] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  const { t, formatNumber: formatNum, formatCurrency: formatCurr } = useLanguage();
  const { userData } = useAuth();

  useEffect(() => {
    loadSales();
  }, []);

  useEffect(() => {
    filterSales();
  }, [sales, searchTerm, dateFilter, statusFilter]);

  const loadSales = async () => {
    try {
      setLoading(true);
      const salesData = await getAllItems('sales');
      // Sort by date (newest first)
      const sortedSales = (salesData || []).sort((a, b) => 
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setSales(sortedSales);
    } catch (error) {
      console.error('Error loading sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSales = () => {
    let filtered = sales;
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(sale =>
        sale.saleNumber?.toLowerCase().includes(term) ||
        sale.customerName?.toLowerCase().includes(term) ||
        sale.cashierName?.toLowerCase().includes(term)
      );
    }
    
    // Filter by date
    if (dateFilter.startDate && dateFilter.endDate) {
      filtered = filtered.filter(sale => {
        const saleDate = sale.createdAt?.split('T')[0];
        return saleDate >= dateFilter.startDate && saleDate <= dateFilter.endDate;
      });
    }
    
    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(sale => sale.status === statusFilter);
    }
    
    setFilteredSales(filtered);
  };

  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateFilter(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case SALE_STATUS.PAID:
        return <span style={{ ...styles.badge, ...styles.badgeSuccess }}>مدفوع</span>;
      case SALE_STATUS.CREDIT:
        return <span style={{ ...styles.badge, ...styles.badgeWarning }}>آجل</span>;
      case SALE_STATUS.PARTIAL:
        return <span style={{ ...styles.badge, ...styles.badgeInfo }}>جزئي</span>;
      default:
        return <span style={styles.badge}>غير محدد</span>;
    }
  };

  const getPaymentMethodBadge = (method) => {
    switch (method) {
      case 'نقدي':
        return <span style={{ ...styles.badge, backgroundColor: '#d5f4e6', color: '#27ae60' }}>💵 نقدي</span>;
      case 'بطاقة':
        return <span style={{ ...styles.badge, backgroundColor: '#e8f4fd', color: '#3498db' }}>💳 بطاقة</span>;
      case 'آجل':
        return <span style={{ ...styles.badge, backgroundColor: '#fef9e7', color: '#f39c12' }}>📝 آجل</span>;
      default:
        return <span style={styles.badge}>{method}</span>;
    }
  };

  const exportToCSV = () => {
    const headers = ['رقم الفاتورة', 'التاريخ', 'العميل', 'الكاشير', 'المجموع', 'المدفوع', 'المتبقي', 'طريقة الدفع', 'الحالة', 'نقاط الولاء'];
    
    const csvData = filteredSales.map(sale => [
      sale.saleNumber,
      formatDate(sale.createdAt),
      sale.customerName,
      sale.cashierName,
      sale.total,
      sale.paid,
      sale.remaining,
      sale.paymentMethod,
      sale.status,
      sale.loyaltyEarned
    ]);
    
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `sales_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const calculateStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = sales.filter(s => s.createdAt?.startsWith(today));
    
    return {
      totalSales: sales.length,
      todaySales: todaySales.length,
      totalRevenue: sales.reduce((sum, s) => sum + (s.total || 0), 0),
      todayRevenue: todaySales.reduce((sum, s) => sum + (s.total || 0), 0),
      totalPaid: sales.reduce((sum, s) => sum + (s.paid || 0), 0),
      totalRemaining: sales.reduce((sum, s) => sum + (s.remaining || 0), 0),
      creditSales: sales.filter(s => s.status === SALE_STATUS.CREDIT).length
    };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
        <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
        <p>جاري تحميل المبيعات...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>💰 {t('sales')}</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={exportToCSV}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            📊 تصدير إلى Excel
          </button>
          <button 
            onClick={loadSales}
            style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            🔄 تحديث
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ ...styles.grid, ...styles.grid4, gap: '20px', marginBottom: '20px' }}>
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>إجمالي المبيعات</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2c3e50' }}>
            {formatNum(stats.totalSales)}
          </div>
          <div style={{ fontSize: '12px', color: '#27ae60', marginTop: '5px' }}>
            {formatNum(stats.todaySales)} اليوم
          </div>
        </div>
        
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>إجمالي الإيرادات</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#27ae60' }}>
            {formatCurr(stats.totalRevenue)}
          </div>
          <div style={{ fontSize: '12px', color: '#27ae60', marginTop: '5px' }}>
            {formatCurr(stats.todayRevenue)} اليوم
          </div>
        </div>
        
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>المبلغ المتبقي</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f39c12' }}>
            {formatCurr(stats.totalRemaining)}
          </div>
          <div style={{ fontSize: '12px', color: '#f39c12', marginTop: '5px' }}>
            {formatNum(stats.creditSales)} فاتورة آجلة
          </div>
        </div>
        
        <div style={styles.card}>
          <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>المدفوع</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#3498db' }}>
            {formatCurr(stats.totalPaid)}
          </div>
          <div style={{ fontSize: '12px', color: '#3498db', marginTop: '5px' }}>
            {formatCurr(stats.totalRevenue - stats.totalRemaining)} صافي المدخولات
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ ...styles.card, marginBottom: '20px' }}>
        <div style={{ ...styles.grid, ...styles.grid4, gap: '15px' }}>
          <div>
            <label style={styles.label}>بحث</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث برقم الفاتورة، اسم العميل، أو الكاشير..."
              style={styles.input}
            />
          </div>
          
          <div>
            <label style={styles.label}>من تاريخ</label>
            <input
              type="date"
              name="startDate"
              value={dateFilter.startDate}
              onChange={handleDateChange}
              style={styles.input}
            />
          </div>
          
          <div>
            <label style={styles.label}>إلى تاريخ</label>
            <input
              type="date"
              name="endDate"
              value={dateFilter.endDate}
              onChange={handleDateChange}
              style={styles.input}
            />
          </div>
          
          <div>
            <label style={styles.label}>حالة الفاتورة</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={styles.select}
            >
              <option value="all">جميع الحالات</option>
              <option value={SALE_STATUS.PAID}>مدفوع</option>
              <option value={SALE_STATUS.CREDIT}>آجل</option>
              <option value={SALE_STATUS.PARTIAL}>جزئي</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sales Table */}
      {filteredSales.length === 0 ? (
        <div style={{ ...styles.card, ...styles.textCenter, ...styles.p4 }}>
          <div style={{ fontSize: '48px', color: '#ddd', marginBottom: '20px' }}>💰</div>
          <h3>لا توجد مبيعات</h3>
          <p style={{ color: '#7f8c8d', marginBottom: '20px' }}>
            {searchTerm || dateFilter.startDate !== new Date().toISOString().split('T')[0] 
              ? 'لم يتم العثور على مبيعات مطابقة للبحث' 
              : 'لم يتم تسجيل أي مبيعات بعد'}
          </p>
          <a href="/pos" style={{ ...styles.button, ...styles.buttonPrimary }}>
            🛒 بدء بيع جديد
          </a>
        </div>
      ) : (
        <div style={{ ...styles.card, overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.tableHeader}>{t('saleNumber')}</th>
                <th style={styles.tableHeader}>{t('date')}</th>
                <th style={styles.tableHeader}>{t('customer')}</th>
                <th style={styles.tableHeader}>{t('cashier')}</th>
                <th style={styles.tableHeader}>{t('total')}</th>
                <th style={styles.tableHeader}>{t('paid')}</th>
                <th style={styles.tableHeader}>{t('remaining')}</th>
                <th style={styles.tableHeader}>طريقة الدفع</th>
                <th style={styles.tableHeader}>{t('status')}</th>
                <th style={styles.tableHeader}>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredSales.map((sale, index) => (
                <tr key={sale.saleId} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                  <td style={styles.tableCell}>
                    <strong>{sale.saleNumber}</strong>
                    {sale.offline && (
                      <div style={{ fontSize: '10px', color: '#f39c12' }}>🔄 غير مزامن</div>
                    )}
                  </td>
                  <td style={styles.tableCell}>
                    {formatDate(sale.createdAt)}
                  </td>
                  <td style={styles.tableCell}>
                    {sale.customerName}
                    {sale.customerId && (
                      <div style={{ fontSize: '10px', color: '#3498db' }}>
                        <a 
                          href={`/customers?search=${sale.customerId}`}
                          style={{ color: 'inherit', textDecoration: 'none' }}
                        >
                          عرض الملف
                        </a>
                      </div>
                    )}
                  </td>
                  <td style={styles.tableCell}>
                    {sale.cashierName}
                  </td>
                  <td style={{ ...styles.tableCell, fontWeight: 'bold', color: '#27ae60' }}>
                    {formatCurr(sale.total)}
                  </td>
                  <td style={styles.tableCell}>
                    {formatCurr(sale.paid)}
                  </td>
                  <td style={styles.tableCell}>
                    {sale.remaining > 0 ? (
                      <span style={{ color: '#e74c3c', fontWeight: 'bold' }}>
                        {formatCurr(sale.remaining)}
                      </span>
                    ) : (
                      <span style={{ color: '#95a5a6' }}>٠</span>
                    )}
                  </td>
                  <td style={styles.tableCell}>
                    {getPaymentMethodBadge(sale.paymentMethod)}
                  </td>
                  <td style={styles.tableCell}>
                    {getStatusBadge(sale.status)}
                  </td>
                  <td style={styles.tableCell}>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button 
                        onClick={() => {
                          setSelectedSale(sale);
                          setShowDetails(true);
                        }}
                        style={{ 
                          ...styles.button, 
                          padding: '5px 10px',
                          fontSize: '12px'
                        }}
                      >
                        👁️ عرض
                      </button>
                      <button 
                        onClick={() => {
                          setSelectedSale(sale);
                          setShowReceipt(true);
                        }}
                        style={{ 
                          ...styles.button, 
                          backgroundColor: '#f39c12',
                          padding: '5px 10px',
                          fontSize: '12px'
                        }}
                      >
                        🖨️ طباعة
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* Pagination */}
          <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginTop: '20px', padding: '10px' }}>
            <div style={{ fontSize: '14px', color: '#7f8c8d' }}>
              عرض {filteredSales.length} من أصل {sales.length} فاتورة
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button style={{ ...styles.button, padding: '5px 15px' }}>
                السابق
              </button>
              <button style={{ ...styles.button, padding: '5px 15px' }}>
                التالي
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sale Details Modal */}
      {showDetails && selectedSale && (
        <div style={styles.modalOverlay} onClick={() => setShowDetails(false)}>
          <div style={{ ...styles.modalContent, maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>تفاصيل الفاتورة #{selectedSale.saleNumber}</h2>
              <button 
                onClick={() => setShowDetails(false)}
                style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ ...styles.grid, ...styles.grid2, gap: '20px', marginBottom: '20px' }}>
              <div>
                <h3 style={{ marginBottom: '10px' }}>معلومات الفاتورة</h3>
                <div style={{ backgroundColor: '#f8f9fa', padding: '15px', borderRadius: '5px' }}>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>رقم الفاتورة:</span>
                    <strong>{selectedSale.saleNumber}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>التاريخ والوقت:</span>
                    <strong>{formatDate(selectedSale.createdAt)}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>الكاشير:</span>
                    <strong>{selectedSale.cashierName}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>العميل:</span>
                    <strong>{selectedSale.customerName}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                    <span>نقاط الولاء:</span>
                    <strong style={{ color: '#f39c12' }}>+{formatNum(selectedSale.loyaltyEarned)}</strong>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 style={{ marginBottom: '10px' }}>المدفوعات</h3>
                <div style={{ backgroundColor: '#f8f9fa', padding: '15px', borderRadius: '5px' }}>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>طريقة الدفع:</span>
                    <strong>{selectedSale.paymentMethod}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>حالة الفاتورة:</span>
                    {getStatusBadge(selectedSale.status)}
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>المجموع الفرعي:</span>
                    <strong>{formatCurr(selectedSale.subtotal)}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>الخصم:</span>
                    <strong style={{ color: '#e74c3c' }}>-{formatCurr(selectedSale.discount)}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>الإجمالي:</span>
                    <strong style={{ color: '#27ae60', fontSize: '18px' }}>{formatCurr(selectedSale.total)}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween, marginBottom: '8px' }}>
                    <span>المدفوع:</span>
                    <strong>{formatCurr(selectedSale.paid)}</strong>
                  </div>
                  <div style={{ ...styles.flex, ...styles.justifyBetween }}>
                    <span>المتبقي:</span>
                    <strong style={{ color: selectedSale.remaining > 0 ? '#e74c3c' : '#27ae60' }}>
                      {formatCurr(selectedSale.remaining)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
            
            <h3 style={{ marginBottom: '10px' }}>المنتجات</h3>
            <table style={{ ...styles.table, marginBottom: '20px' }}>
              <thead>
                <tr>
                  <th style={styles.tableHeader}>المنتج</th>
                  <th style={styles.tableHeader}>الكمية</th>
                  <th style={styles.tableHeader}>السعر</th>
                  <th style={styles.tableHeader}>المجموع</th>
                </tr>
              </thead>
              <tbody>
                {selectedSale.items.map((item, index) => (
                  <tr key={index}>
                    <td style={styles.tableCell}>{item.name}</td>
                    <td style={styles.tableCell}>{formatNum(item.quantity)}</td>
                    <td style={styles.tableCell}>{formatCurr(item.price)}</td>
                    <td style={styles.tableCell}>{formatCurr(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div style={{ ...styles.flex, gap: '10px' }}>
              <button 
                onClick={() => {
                  setShowDetails(false);
                  setShowReceipt(true);
                }}
                style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
              >
                🖨️ طباعة الفاتورة
              </button>
              <button 
                onClick={() => setShowDetails(false)}
                style={{ ...styles.button, flex: 1 }}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Printer Modal */}
      {showReceipt && selectedSale && (
        <ReceiptPrinter
          sale={selectedSale}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
};

export default Sales;