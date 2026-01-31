import React, { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { getAllItems } from '../services/offlineDB';
import { profitCalculator } from '../services/profitCalculator';
import { formatNumber, formatCurrency, formatDate } from '../utils/helpers';
import { styles } from '../utils/styles';

const Reports = () => {
    const [sales, setSales] = useState([]);
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0]
    });
    const [reportType, setReportType] = useState('sales');
    const [reportData, setReportData] = useState(null);
    const [exporting, setExporting] = useState(false);

    const { t, formatNumber: formatNum, formatCurrency: formatCurr } = useLanguage();

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (sales.length > 0) {
            generateReport();
        }
    }, [dateRange, reportType, sales, products, customers]);

    const loadData = async () => {
        try {
            setLoading(true);
            const [salesData, productsData, customersData] = await Promise.all([
                getAllItems('sales'),
                getAllItems('products'),
                getAllItems('customers')
            ]);

            setSales(salesData || []);
            setProducts(productsData || []);
            setCustomers(customersData || []);

        } catch (error) {
            console.error('Error loading report data:', error);
        } finally {
            setLoading(false);
        }
    };

    const generateReport = () => {
        const filteredSales = sales.filter(sale => {
            const saleDate = sale.createdAt?.split('T')[0];
            return saleDate >= dateRange.startDate && saleDate <= dateRange.endDate;
        });

        switch (reportType) {
            case 'sales':
                generateSalesReport(filteredSales);
                break;
            case 'products':
                generateProductsReport(filteredSales);
                break;
            case 'customers':
                generateCustomersReport(filteredSales);
                break;
            case 'inventory':
                generateInventoryReport();
                break;
            case 'profit':
                generateProfitReport(filteredSales);
                break;
            default:
                generateSalesReport(filteredSales);
        }
    };

    const generateSalesReport = (filteredSales) => {
        const dailySales = {};
        const paymentMethods = {};
        let totalRevenue = 0;
        let totalItems = 0;
        let totalDiscount = 0;
        let totalTax = 0;

        filteredSales.forEach(sale => {
            const date = sale.createdAt?.split('T')[0];

            // Daily sales
            if (!dailySales[date]) {
                dailySales[date] = {
                    revenue: 0,
                    sales: 0,
                    items: 0
                };
            }
            dailySales[date].revenue += sale.total || 0;
            dailySales[date].sales += 1;
            dailySales[date].items += sale.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

            // Payment methods
            const method = sale.paymentMethod || 'غير محدد';
            if (!paymentMethods[method]) {
                paymentMethods[method] = { count: 0, amount: 0 };
            }
            paymentMethods[method].count += 1;
            paymentMethods[method].amount += sale.total || 0;

            // Totals
            totalRevenue += sale.total || 0;
            totalItems += sale.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
            totalDiscount += sale.discount || 0;
        });

        const report = {
            type: 'sales',
            period: `${dateRange.startDate} إلى ${dateRange.endDate}`,
            summary: {
                totalSales: filteredSales.length,
                totalRevenue,
                averageSale: filteredSales.length > 0 ? totalRevenue / filteredSales.length : 0,
                totalItems,
                totalDiscount,
                averageItems: filteredSales.length > 0 ? totalItems / filteredSales.length : 0
            },
            dailySales: Object.entries(dailySales).map(([date, data]) => ({
                date,
                ...data
            })).sort((a, b) => a.date.localeCompare(b.date)),
            paymentMethods: Object.entries(paymentMethods).map(([method, data]) => ({
                method,
                ...data
            })),
            bestDay: Object.entries(dailySales).sort((a, b) => b[1].revenue - a[1].revenue)[0]
        };

        setReportData(report);
    };

    const generateProductsReport = (filteredSales) => {
        const productSales = {};
        const categorySales = {};

        filteredSales.forEach(sale => {
            sale.items?.forEach(item => {
                // Product sales
                if (!productSales[item.productId]) {
                    productSales[item.productId] = {
                        name: item.name,
                        category: item.category,
                        quantity: 0,
                        revenue: 0,
                        cost: 0,
                        profit: 0
                    };
                }
                productSales[item.productId].quantity += item.quantity;
                productSales[item.productId].revenue += item.total;
                productSales[item.productId].cost += (item.costPrice || 0) * item.quantity;
                productSales[item.productId].profit += item.total - ((item.costPrice || 0) * item.quantity);

                // Category sales
                const category = item.category || 'غير مصنف';
                if (!categorySales[category]) {
                    categorySales[category] = {
                        quantity: 0,
                        revenue: 0,
                        profit: 0
                    };
                }
                categorySales[category].quantity += item.quantity;
                categorySales[category].revenue += item.total;
                categorySales[category].profit += item.total - ((item.costPrice || 0) * item.quantity);
            });
        });

        const topProducts = Object.values(productSales)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);

        const topCategories = Object.entries(categorySales)
            .map(([category, data]) => ({ category, ...data }))
            .sort((a, b) => b.revenue - a.revenue);

        const report = {
            type: 'products',
            period: `${dateRange.startDate} إلى ${dateRange.endDate}`,
            summary: {
                totalProductsSold: Object.values(productSales).reduce((sum, p) => sum + p.quantity, 0),
                totalRevenue: Object.values(productSales).reduce((sum, p) => sum + p.revenue, 0),
                totalProfit: Object.values(productSales).reduce((sum, p) => sum + p.profit, 0),
                profitMargin: Object.values(productSales).reduce((sum, p) => sum + p.revenue, 0) > 0
                    ? (Object.values(productSales).reduce((sum, p) => sum + p.profit, 0) /
                        Object.values(productSales).reduce((sum, p) => sum + p.revenue, 0)) * 100
                    : 0,
                uniqueProducts: Object.keys(productSales).length
            },
            topProducts,
            topCategories,
            bestSellingProduct: topProducts[0],
            mostProfitableCategory: topCategories[0]
        };

        setReportData(report);
    };

    const generateCustomersReport = (filteredSales) => {
        const customerSales = {};

        filteredSales.forEach(sale => {
            if (sale.customerId) {
                if (!customerSales[sale.customerId]) {
                    customerSales[sale.customerId] = {
                        name: sale.customerName,
                        sales: 0,
                        revenue: 0,
                        items: 0,
                        averageSpent: 0,
                        lastPurchase: sale.createdAt
                    };
                }
                customerSales[sale.customerId].sales += 1;
                customerSales[sale.customerId].revenue += sale.total || 0;
                customerSales[sale.customerId].items += sale.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
                customerSales[sale.customerId].averageSpent =
                    customerSales[sale.customerId].revenue / customerSales[sale.customerId].sales;
            }
        });

        const topCustomers = Object.values(customerSales)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);

        const loyalCustomers = Object.values(customerSales)
            .sort((a, b) => b.sales - a.sales)
            .slice(0, 10);

        const report = {
            type: 'customers',
            period: `${dateRange.startDate} إلى ${dateRange.endDate}`,
            summary: {
                totalCustomers: Object.keys(customerSales).length,
                totalRevenue: topCustomers.reduce((sum, c) => sum + c.revenue, 0),
                averageRevenuePerCustomer: Object.keys(customerSales).length > 0
                    ? topCustomers.reduce((sum, c) => sum + c.revenue, 0) / Object.keys(customerSales).length
                    : 0,
                repeatCustomers: Object.values(customerSales).filter(c => c.sales > 1).length
            },
            topCustomers,
            loyalCustomers,
            bestCustomer: topCustomers[0],
            mostLoyalCustomer: loyalCustomers[0]
        };

        setReportData(report);
    };

    const generateInventoryReport = () => {
        const inventoryValue = products.reduce((sum, product) =>
            sum + (product.costPrice * product.stock), 0);

        const retailValue = products.reduce((sum, product) =>
            sum + (product.sellingPrice * product.stock), 0);

        const lowStockProducts = products.filter(p => p.stock <= (p.minStock || 0));
        const outOfStockProducts = products.filter(p => p.stock === 0);

        const categoryBreakdown = {};
        products.forEach(product => {
            const category = product.category || 'غير مصنف';
            if (!categoryBreakdown[category]) {
                categoryBreakdown[category] = {
                    count: 0,
                    stock: 0,
                    value: 0
                };
            }
            categoryBreakdown[category].count += 1;
            categoryBreakdown[category].stock += product.stock;
            categoryBreakdown[category].value += product.costPrice * product.stock;
        });

        const report = {
            type: 'inventory',
            generated: new Date().toISOString(),
            summary: {
                totalProducts: products.length,
                totalStock: products.reduce((sum, p) => sum + p.stock, 0),
                inventoryValue,
                retailValue,
                potentialProfit: retailValue - inventoryValue,
                lowStockCount: lowStockProducts.length,
                outOfStockCount: outOfStockProducts.length
            },
            categoryBreakdown: Object.entries(categoryBreakdown)
                .map(([category, data]) => ({ category, ...data }))
                .sort((a, b) => b.value - a.value),
            lowStockProducts: lowStockProducts.slice(0, 10),
            outOfStockProducts: outOfStockProducts.slice(0, 10),
            mostValuableCategory: Object.entries(categoryBreakdown)
                .sort((a, b) => b[1].value - a[1].value)[0]
        };

        setReportData(report);
    };

    const generateProfitReport = (filteredSales) => {
        const profitReport = profitCalculator.generateProfitReport(
            filteredSales,
            new Date(dateRange.startDate),
            new Date(dateRange.endDate + 'T23:59:59')
        );

        const report = {
            type: 'profit',
            period: `${dateRange.startDate} إلى ${dateRange.endDate}`,
            ...profitReport,
            profitMargin: profitReport.totalRevenue > 0
                ? (profitReport.totalProfit / profitReport.totalRevenue) * 100
                : 0
        };

        setReportData(report);
    };

    const exportReport = () => {
        setExporting(true);

        try {
            let csvContent = '';

            switch (reportType) {
                case 'sales':
                    csvContent = exportSalesReport();
                    break;
                case 'products':
                    csvContent = exportProductsReport();
                    break;
                case 'customers':
                  //  csvContent = exportCustomersReport();
                    break;
                case 'inventory':
                   // csvContent = exportInventoryReport();
                    break;
                case 'profit':
                  //  csvContent = exportProfitReport();
                    break;
            }

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `report_${reportType}_${dateRange.startDate}_${dateRange.endDate}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

        } catch (error) {
            console.error('Error exporting report:', error);
            alert('حدث خطأ أثناء تصدير التقرير');
        } finally {
            setExporting(false);
        }
    };

    const exportSalesReport = () => {
        const headers = ['التاريخ', 'عدد المبيعات', 'الإيرادات', 'عدد القطع', 'متوسط المبيع'];
        const rows = reportData.dailySales.map(day => [
            day.date,
            day.sales,
            day.revenue,
            day.items,
            day.sales > 0 ? day.revenue / day.sales : 0
        ]);

        return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    };

    const exportProductsReport = () => {
        const headers = ['المنتج', 'الفئة', 'الكمية المباعة', 'الإيرادات', 'التكلفة', 'الربح', 'هامش الربح'];
        const rows = reportData.topProducts.map(product => [
            product.name,
            product.category,
            product.quantity,
            product.revenue,
            product.cost,
            product.profit,
            product.revenue > 0 ? (product.profit / product.revenue) * 100 : 0
        ]);

        return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    };

    const printReport = () => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <title>تقرير النظام</title>
        <style>
          @media print {
            @page {
              margin: 20mm;
            }
            body {
              font-family: 'Arial', sans-serif;
              line-height: 1.6;
            }
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Arial', sans-serif;
            padding: 20px;
            direction: rtl;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .report-info {
            margin-bottom: 30px;
          }
          .summary {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 5px;
            margin-bottom: 30px;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-top: 15px;
          }
          .summary-item {
            text-align: center;
            padding: 15px;
            background: white;
            border-radius: 5px;
            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          th, td {
            padding: 10px;
            border: 1px solid #ddd;
            text-align: right;
          }
          th {
            background-color: #34495e;
            color: white;
          }
          .footer {
            margin-top: 40px;
            text-align: center;
            color: #7f8c8d;
            font-size: 12px;
            border-top: 1px solid #ddd;
            padding-top: 20px;
          }
        </style>
      </head>
      <body>
        ${generatePrintHTML()}
      </body>
      </html>
    `);

        printWindow.document.close();
        printWindow.focus();

        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    const generatePrintHTML = () => {
        if (!reportData) return '';

        let content = `
      <div class="header">
        <h1>تقرير ${getReportTypeName(reportData.type)}</h1>
        <h3>${reportData.period || ''}</h3>
        <p>تم إنشاء التقرير في: ${new Date().toLocaleString('ar-SA')}</p>
      </div>
      
      <div class="summary">
        <h2>ملخص التقرير</h2>
        <div class="summary-grid">
    `;

        // Add summary stats based on report type
        Object.entries(reportData.summary || {}).forEach(([key, value]) => {
            content += `
        <div class="summary-item">
          <div style="font-size: 14px; color: #7f8c8d; margin-bottom: 5px">${getSummaryLabel(key)}</div>
          <div style="font-size: 18px; font-weight: bold; color: #2c3e50">
            ${typeof value === 'number' && key.includes('Revenue') ? formatCurr(value) :
                    typeof value === 'number' && key.includes('Profit') ? formatCurr(value) :
                        typeof value === 'number' && key.includes('Margin') ? value.toFixed(2) + '%' :
                            typeof value === 'number' && key.includes('Average') ? formatCurr(value) :
                                typeof value === 'number' ? formatNum(value) : value}
          </div>
        </div>
      `;
        });

        content += '</div></div>';

        // Add detailed tables based on report type
        if (reportData.dailySales) {
            content += `
        <h2>المبيعات اليومية</h2>
        <table>
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>عدد المبيعات</th>
              <th>الإيرادات</th>
              <th>عدد القطع</th>
              <th>متوسط المبيع</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.dailySales.map(day => `
              <tr>
                <td>${day.date}</td>
                <td>${formatNum(day.sales)}</td>
                <td>${formatCurr(day.revenue)}</td>
                <td>${formatNum(day.items)}</td>
                <td>${formatCurr(day.sales > 0 ? day.revenue / day.sales : 0)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
        }

        if (reportData.topProducts) {
            content += `
        <h2>أفضل المنتجات مبيعاً</h2>
        <table>
          <thead>
            <tr>
              <th>المنتج</th>
              <th>الفئة</th>
              <th>الكمية</th>
              <th>الإيرادات</th>
              <th>الربح</th>
              <th>هامش الربح</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.topProducts.map(product => `
              <tr>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${formatNum(product.quantity)}</td>
                <td>${formatCurr(product.revenue)}</td>
                <td>${formatCurr(product.profit)}</td>
                <td>${product.revenue > 0 ? ((product.profit / product.revenue) * 100).toFixed(2) + '%' : '0%'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
        }

        if (reportData.topCustomers) {
            content += `
        <h2>أفضل العملاء</h2>
        <table>
          <thead>
            <tr>
              <th>اسم العميل</th>
              <th>عدد المبيعات</th>
              <th>إجمالي الإنفاق</th>
              <th>عدد القطع</th>
              <th>متوسط الشراء</th>
              <th>آخر شراء</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.topCustomers.map(customer => `
              <tr>
                <td>${customer.name}</td>
                <td>${formatNum(customer.sales)}</td>
                <td>${formatCurr(customer.revenue)}</td>
                <td>${formatNum(customer.items)}</td>
                <td>${formatCurr(customer.averageSpent)}</td>
                <td>${new Date(customer.lastPurchase).toLocaleDateString('ar-SA')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
        }

        content += `
      <div class="footer">
        <p>نظام نقاط البيع - تقارير النظام</p>
        <p>تم إنشاء التقرير تلقائياً بواسطة النظام</p>
      </div>
    `;

        return content;
    };

    const getReportTypeName = (type) => {
        switch (type) {
            case 'sales': return 'المبيعات';
            case 'products': return 'المنتجات';
            case 'customers': return 'العملاء';
            case 'inventory': return 'المخزون';
            case 'profit': return 'الربح';
            default: return 'النظام';
        }
    };

    const getSummaryLabel = (key) => {
        const labels = {
            totalSales: 'إجمالي المبيعات',
            totalRevenue: 'إجمالي الإيرادات',
            averageSale: 'متوسط المبيع',
            totalItems: 'إجمالي القطع',
            totalDiscount: 'إجمالي الخصومات',
            averageItems: 'متوسط القطع',
            totalProductsSold: 'إجمالي المنتجات المباعة',
            totalProfit: 'إجمالي الربح',
            profitMargin: 'هامش الربح',
            uniqueProducts: 'منتجات فريدة',
            totalCustomers: 'إجمالي العملاء',
            averageRevenuePerCustomer: 'متوسط الإنفاق لكل عميل',
            repeatCustomers: 'العملاء المتكررين',
            totalStock: 'إجمالي المخزون',
            inventoryValue: 'قيمة المخزون',
            retailValue: 'قيمة التجزئة',
            potentialProfit: 'الربح المحتمل',
            lowStockCount: 'منخفض المخزون',
            outOfStockCount: 'نفذ من المخزون'
        };

        return labels[key] || key;
    };

    const reportTypes = [
        { id: 'sales', label: 'المبيعات', icon: '💰' },
        { id: 'products', label: 'المنتجات', icon: '📦' },
        { id: 'customers', label: 'العملاء', icon: '👥' },
        { id: 'inventory', label: 'المخزون', icon: '📊' },
        { id: 'profit', label: 'الربح', icon: '📈' }
    ];

    if (loading) {
        return (
            <div style={{ ...styles.container, ...styles.textCenter, ...styles.p4 }}>
                <div style={{ ...styles.spinner, width: '50px', height: '50px', margin: '0 auto 20px' }}></div>
                <p>جاري تحميل بيانات التقارير...</p>
            </div>
        );
    }

    return (
        <div>
            <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
                <h1 style={{ margin: 0 }}>📊 {t('reports') || 'التقارير'}</h1>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                        onClick={printReport}
                        style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
                        disabled={!reportData}
                    >
                        🖨️ طباعة التقرير
                    </button>
                    <button
                        onClick={exportReport}
                        style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
                        disabled={!reportData || exporting}
                    >
                        {exporting ? 'جاري التصدير...' : '📥 تصدير إلى Excel'}
                    </button>
                    <button
                        onClick={loadData}
                        style={{ ...styles.button, display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        🔄 تحديث
                    </button>
                </div>
            </div>

            {/* Report Controls */}
            <div style={{ ...styles.card, marginBottom: '20px' }}>
                <div style={{ ...styles.grid, ...styles.grid4, gap: '15px' }}>
                    <div>
                        <label style={styles.label}>نوع التقرير</label>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            {reportTypes.map(type => (
                                <button
                                    key={type.id}
                                    onClick={() => setReportType(type.id)}
                                    style={{
                                        padding: '10px 15px',
                                        backgroundColor: reportType === type.id ? '#3498db' : '#ecf0f1',
                                        color: reportType === type.id ? 'white' : '#333',
                                        border: 'none',
                                        borderRadius: '5px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: reportType === type.id ? 'bold' : 'normal',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px'
                                    }}
                                >
                                    <span>{type.icon}</span>
                                    <span>{type.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label style={styles.label}>من تاريخ</label>
                        <input
                            type="date"
                            value={dateRange.startDate}
                            onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                            style={styles.input}
                        />
                    </div>

                    <div>
                        <label style={styles.label}>إلى تاريخ</label>
                        <input
                            type="date"
                            value={dateRange.endDate}
                            onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                            style={styles.input}
                        />
                    </div>

                    <div>
                        <label style={styles.label}>الفترة</label>
                        <select
                            onChange={(e) => {
                                const value = e.target.value;
                                const endDate = new Date().toISOString().split('T')[0];
                                let startDate = new Date();

                                switch (value) {
                                    case 'today':
                                        startDate = new Date();
                                        break;
                                    case 'yesterday':
                                        startDate.setDate(startDate.getDate() - 1);
                                        break;
                                    case 'week':
                                        startDate.setDate(startDate.getDate() - 7);
                                        break;
                                    case 'month':
                                        startDate.setMonth(startDate.getMonth() - 1);
                                        break;
                                    case 'quarter':
                                        startDate.setMonth(startDate.getMonth() - 3);
                                        break;
                                    case 'year':
                                        startDate.setFullYear(startDate.getFullYear() - 1);
                                        break;
                                }

                                setDateRange({
                                    startDate: startDate.toISOString().split('T')[0],
                                    endDate
                                });
                            }}
                            style={styles.select}
                        >
                            <option value="">اختر فترة</option>
                            <option value="today">اليوم</option>
                            <option value="yesterday">أمس</option>
                            <option value="week">آخر 7 أيام</option>
                            <option value="month">آخر 30 يوم</option>
                            <option value="quarter">آخر 3 أشهر</option>
                            <option value="year">آخر سنة</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Report Content */}
            {!reportData ? (
                <div style={{ ...styles.card, ...styles.textCenter, ...styles.p4 }}>
                    <div style={{ fontSize: '48px', color: '#ddd', marginBottom: '20px' }}>📊</div>
                    <h3>اختر نوع التقرير والفترة</h3>
                    <p style={{ color: '#7f8c8d' }}>
                        اختر نوع التقرير والفترة الزمنية لعرض البيانات
                    </p>
                </div>
            ) : (
                <div>
                    {/* Report Header */}
                    <div style={{ ...styles.card, marginBottom: '20px' }}>
                        <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter }}>
                            <div>
                                <h2 style={{ margin: 0 }}>{getReportTypeName(reportData.type)}</h2>
                                <p style={{ color: '#7f8c8d', marginTop: '5px' }}>
                                    {reportData.period} • تم إنشاء التقرير في {new Date().toLocaleString('ar-SA')}
                                </p>
                            </div>
                            <div style={{
                                backgroundColor: '#e3f2fd',
                                padding: '10px 20px',
                                borderRadius: '5px',
                                textAlign: 'center'
                            }}>
                                <div style={{ fontSize: '12px', color: '#3498db' }}>عدد السجلات</div>
                                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#3498db' }}>
                                    {formatNum(reportData.summary?.totalSales ||
                                        reportData.summary?.totalProductsSold ||
                                        reportData.summary?.totalCustomers ||
                                        reportData.summary?.totalProducts || 0)}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Summary Stats */}
                    <div style={{ ...styles.grid, gap: '20px', marginBottom: '20px' }}>
                        {Object.entries(reportData.summary || {}).map(([key, value], index) => (
                            <div key={key} style={styles.card}>
                                <div style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '5px' }}>
                                    {getSummaryLabel(key)}
                                </div>
                                <div style={{
                                    fontSize: '24px',
                                    fontWeight: 'bold',
                                    color: index % 3 === 0 ? '#3498db' :
                                        index % 3 === 1 ? '#27ae60' : '#f39c12'
                                }}>
                                    {typeof value === 'number' && key.includes('Revenue') ? formatCurr(value) :
                                        typeof value === 'number' && key.includes('Profit') ? formatCurr(value) :
                                            typeof value === 'number' && key.includes('Margin') ? value.toFixed(2) + '%' :
                                                typeof value === 'number' && key.includes('Average') ? formatCurr(value) :
                                                    typeof value === 'number' ? formatNum(value) : value}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Detailed Tables */}
                    {reportData.dailySales && (
                        <div style={{ ...styles.card, marginBottom: '20px' }}>
                            <h3 style={{ marginBottom: '15px' }}>المبيعات اليومية</h3>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.tableHeader}>التاريخ</th>
                                            <th style={styles.tableHeader}>عدد المبيعات</th>
                                            <th style={styles.tableHeader}>الإيرادات</th>
                                            <th style={styles.tableHeader}>عدد القطع</th>
                                            <th style={styles.tableHeader}>متوسط المبيع</th>
                                            <th style={styles.tableHeader}>متوسط القطع</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reportData.dailySales.map((day, index) => (
                                            <tr key={day.date} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                                                <td style={styles.tableCell}>{day.date}</td>
                                                <td style={styles.tableCell}>{formatNum(day.sales)}</td>
                                                <td style={styles.tableCell}>{formatCurr(day.revenue)}</td>
                                                <td style={styles.tableCell}>{formatNum(day.items)}</td>
                                                <td style={styles.tableCell}>{formatCurr(day.sales > 0 ? day.revenue / day.sales : 0)}</td>
                                                <td style={styles.tableCell}>
                                                    {formatNum(day.sales > 0 ? day.items / day.sales : 0)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {reportData.topProducts && (
                        <div style={{ ...styles.card, marginBottom: '20px' }}>
                            <h3 style={{ marginBottom: '15px' }}>أفضل المنتجات مبيعاً</h3>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.tableHeader}>المنتج</th>
                                            <th style={styles.tableHeader}>الفئة</th>
                                            <th style={styles.tableHeader}>الكمية</th>
                                            <th style={styles.tableHeader}>الإيرادات</th>
                                            <th style={styles.tableHeader}>التكلفة</th>
                                            <th style={styles.tableHeader}>الربح</th>
                                            <th style={styles.tableHeader}>هامش الربح</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reportData.topProducts.map((product, index) => (
                                            <tr key={product.name} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                                                <td style={styles.tableCell}>{product.name}</td>
                                                <td style={styles.tableCell}>{product.category}</td>
                                                <td style={styles.tableCell}>{formatNum(product.quantity)}</td>
                                                <td style={styles.tableCell}>{formatCurr(product.revenue)}</td>
                                                <td style={styles.tableCell}>{formatCurr(product.cost)}</td>
                                                <td style={styles.tableCell}>{formatCurr(product.profit)}</td>
                                                <td style={styles.tableCell}>
                                                    <span style={{
                                                        color: (product.profit / product.revenue) * 100 > 20 ? '#27ae60' :
                                                            (product.profit / product.revenue) * 100 > 10 ? '#f39c12' : '#e74c3c',
                                                        fontWeight: 'bold'
                                                    }}>
                                                        {product.revenue > 0 ? ((product.profit / product.revenue) * 100).toFixed(2) + '%' : '0%'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {reportData.topCustomers && (
                        <div style={{ ...styles.card, marginBottom: '20px' }}>
                            <h3 style={{ marginBottom: '15px' }}>أفضل العملاء</h3>
                            <div style={{ overflowX: 'auto' }}>
                                <table style={styles.table}>
                                    <thead>
                                        <tr>
                                            <th style={styles.tableHeader}>اسم العميل</th>
                                            <th style={styles.tableHeader}>عدد المبيعات</th>
                                            <th style={styles.tableHeader}>إجمالي الإنفاق</th>
                                            <th style={styles.tableHeader}>عدد القطع</th>
                                            <th style={styles.tableHeader}>متوسط الشراء</th>
                                            <th style={styles.tableHeader}>آخر شراء</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reportData.topCustomers.map((customer, index) => (
                                            <tr key={customer.name} style={index % 2 === 0 ? { backgroundColor: '#f9f9f9' } : {}}>
                                                <td style={styles.tableCell}>{customer.name}</td>
                                                <td style={styles.tableCell}>{formatNum(customer.sales)}</td>
                                                <td style={styles.tableCell}>{formatCurr(customer.revenue)}</td>
                                                <td style={styles.tableCell}>{formatNum(customer.items)}</td>
                                                <td style={styles.tableCell}>{formatCurr(customer.averageSpent)}</td>
                                                <td style={styles.tableCell}>
                                                    {new Date(customer.lastPurchase).toLocaleDateString('ar-SA')}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Charts Placeholder */}
                    <div style={{ ...styles.card, marginBottom: '20px' }}>
                        <h3 style={{ marginBottom: '15px' }}>رسوم بيانية</h3>
                        <div style={{
                            backgroundColor: '#f8f9fa',
                            padding: '40px',
                            borderRadius: '5px',
                            textAlign: 'center',
                            color: '#95a5a6'
                        }}>
                            <div style={{ fontSize: '48px', marginBottom: '20px' }}>📈</div>
                            <h4>الرسوم البيانية للتقرير</h4>
                            <p>سيتم إضافة الرسوم البيانية في تحديثات لاحقة</p>
                            <p style={{ fontSize: '12px', marginTop: '10px' }}>
                                يمكنك تصدير البيانات إلى Excel لعرض الرسوم البيانية
                            </p>
                        </div>
                    </div>

                    {/* Insights */}
                    <div style={{ ...styles.card }}>
                        <h3 style={{ marginBottom: '15px' }}>تحليل وأفكار</h3>
                        <div style={{ ...styles.grid, ...styles.grid2, gap: '20px' }}>
                            <div style={{
                                backgroundColor: '#e3f2fd',
                                padding: '20px',
                                borderRadius: '5px'
                            }}>
                                <h4 style={{ marginTop: 0 }}>ملاحظات مهمة</h4>
                                <ul style={{ margin: '10px 0', paddingRight: '20px' }}>
                                    <li style={{ marginBottom: '5px' }}>أفضل يوم مبيعات: {reportData.bestDay?.date || 'غير متوفر'}</li>
                                    <li style={{ marginBottom: '5px' }}>أفضل منتج: {reportData.bestSellingProduct?.name || 'غير متوفر'}</li>
                                    <li style={{ marginBottom: '5px' }}>أفضل عميل: {reportData.bestCustomer?.name || 'غير متوفر'}</li>
                                    <li>أكثر فئة ربحاً: {reportData.mostProfitableCategory?.category || 'غير متوفر'}</li>
                                </ul>
                            </div>

                            <div style={{
                                backgroundColor: '#d5f4e6',
                                padding: '20px',
                                borderRadius: '5px'
                            }}>
                                <h4 style={{ marginTop: 0 }}>توصيات</h4>
                                <ul style={{ margin: '10px 0', paddingRight: '20px' }}>
                                    <li style={{ marginBottom: '5px' }}>زيادة مخزون المنتجات الأكثر مبيعاً</li>
                                    <li style={{ marginBottom: '5px' }}>تخصيص عروض للعملاء المميزين</li>
                                    <li style={{ marginBottom: '5px' }}>مراجعة أسعار المنتجات قليلة المبيعات</li>
                                    <li>تحسين العرض للفئات الأكثر ربحاً</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Reports;