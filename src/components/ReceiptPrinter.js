import React, { useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, formatDate, generateReceiptNumber } from '../utils/helpers';
import { styles } from '../utils/styles';

const ReceiptPrinter = ({ 
  sale, 
  storeSettings, 
  onClose 
}) => {
  const receiptRef = useRef();
  const { t, isArabic, formatCurrency } = useLanguage();

  const printReceipt = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="${isArabic ? 'rtl' : 'ltr'}" lang="${isArabic ? 'ar' : 'en'}">
      <head>
        <title>فاتورة مبيعات</title>
        <style>
          @media print {
            @page {
              margin: 0;
              size: 80mm auto;
            }
            body {
              margin: 0;
              padding: 10px;
              font-family: 'Courier New', monospace;
              font-size: 12px;
            }
          }
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Courier New', monospace;
            font-size: 12px;
            padding: 10px;
            width: 80mm;
            max-width: 80mm;
          }
          .header {
            text-align: center;
            margin-bottom: 10px;
            border-bottom: 1px dashed #000;
            padding-bottom: 10px;
          }
          .store-name {
            font-weight: bold;
            font-size: 14px;
            margin-bottom: 5px;
          }
          .receipt-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            font-size: 11px;
          }
          .items-table {
            width: 100%;
            border-collapse: collapse;
            margin: 10px 0;
          }
          .items-table th {
            border-bottom: 1px dashed #000;
            padding: 5px 0;
            text-align: ${isArabic ? 'right' : 'left'};
            font-weight: bold;
          }
          .items-table td {
            padding: 3px 0;
            text-align: ${isArabic ? 'right' : 'left'};
          }
          .total-section {
            border-top: 1px dashed #000;
            margin-top: 10px;
            padding-top: 10px;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            margin: 3px 0;
          }
          .footer {
            text-align: center;
            margin-top: 20px;
            padding-top: 10px;
            border-top: 1px dashed #000;
            font-size: 10px;
          }
          .barcode {
            text-align: center;
            margin: 10px 0;
          }
          .thank-you {
            text-align: center;
            font-weight: bold;
            margin: 10px 0;
          }
          .arabic-text {
            direction: rtl;
            text-align: right;
          }
          .english-text {
            direction: ltr;
            text-align: left;
          }
        </style>
      </head>
      <body class="${isArabic ? 'arabic-text' : 'english-text'}">
        ${generateReceiptHTML()}
      </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    
    // Give time for content to load
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const generateReceiptHTML = () => {
    const { storeName = 'متجر نقاط البيع', currency = 'ريال' } = storeSettings || {};
    
    return `
      <div class="header">
        <div class="store-name">${storeName}</div>
        <div>${t('receipt')}</div>
      </div>
      
      <div class="receipt-info">
        <div>${t('saleNumber')}: ${sale.saleNumber}</div>
        <div>${formatDate(sale.createdAt, isArabic ? 'ar' : 'en')}</div>
      </div>
      
      <div class="receipt-info">
        <div>${t('cashier')}: ${sale.cashierName}</div>
        <div>${t('customer')}: ${sale.customerName || 'زائر'}</div>
      </div>
      
      <table class="items-table">
        <thead>
          <tr>
            <th>${t('productName')}</th>
            <th>${t('quantity')}</th>
            <th>${t('price')}</th>
            <th>${t('total')}</th>
          </tr>
        </thead>
        <tbody>
          ${sale.items.map(item => `
            <tr>
              <td>${item.name}</td>
              <td>${formatNumber(item.quantity, isArabic ? 'ar' : 'en')}</td>
              <td>${formatNumber(item.price, isArabic ? 'ar' : 'en')}</td>
              <td>${formatNumber(item.total, isArabic ? 'ar' : 'en')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <div class="total-section">
        <div class="total-row">
          <span>${t('subtotal')}:</span>
          <span>${formatNumber(sale.subtotal, isArabic ? 'ar' : 'en')} ${currency}</span>
        </div>
        ${sale.discount > 0 ? `
          <div class="total-row">
            <span>${t('discount')}:</span>
            <span>-${formatNumber(sale.discount, isArabic ? 'ar' : 'en')} ${currency}</span>
          </div>
        ` : ''}
        <div class="total-row" style="font-weight: bold; border-top: 1px solid #000; padding-top: 5px; margin-top: 5px;">
          <span>${t('grandTotal')}:</span>
          <span>${formatNumber(sale.total, isArabic ? 'ar' : 'en')} ${currency}</span>
        </div>
        <div class="total-row">
          <span>${t('paid')}:</span>
          <span>${formatNumber(sale.paid, isArabic ? 'ar' : 'en')} ${currency}</span>
        </div>
        ${sale.remaining > 0 ? `
          <div class="total-row">
            <span>${t('remaining')}:</span>
            <span>${formatNumber(sale.remaining, isArabic ? 'ar' : 'en')} ${currency}</span>
          </div>
        ` : `
          <div class="total-row">
            <span>${t('change')}:</span>
            <span>${formatNumber(sale.paid - sale.total, isArabic ? 'ar' : 'en')} ${currency}</span>
          </div>
        `}
        <div class="total-row">
          <span>${t('paymentMethod')}:</span>
          <span>${sale.paymentMethod}</span>
        </div>
        ${sale.loyaltyEarned > 0 ? `
          <div class="total-row">
            <span>${t('loyaltyPoints')}:</span>
            <span>+${formatNumber(sale.loyaltyEarned, isArabic ? 'ar' : 'en')}</span>
          </div>
        ` : ''}
      </div>
      
      <div class="barcode">
        <div>${generateBarcode(sale.saleNumber)}</div>
        <div style="font-size: 10px; margin-top: 5px;">${sale.saleNumber}</div>
      </div>
      
      <div class="thank-you">
        ${t('thankYou')}
      </div>
      
      <div class="footer">
        <div>${storeSettings?.receiptFooter || t('receiptFooter')}</div>
        <div>${new Date().toLocaleDateString('ar-SA')}</div>
        <div>${sale.offline ? '(مبيع دون اتصال)' : ''}</div>
      </div>
    `;
  };

  const generateBarcode = (text) => {
    // Simple barcode simulation
    return text.split('').map(char => {
      const code = char.charCodeAt(0);
      return '█'.repeat(code % 5 + 1) + ' ';
    }).join('');
  };

  const previewStyle = {
    ...styles.card,
    maxWidth: '400px',
    maxHeight: '80vh',
    overflowY: 'auto',
    backgroundColor: 'white',
    boxShadow: '0 5px 20px rgba(0,0,0,0.2)'
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={previewStyle} onClick={(e) => e.stopPropagation()} ref={receiptRef}>
        <div style={{ ...styles.flex, ...styles.justifyBetween, ...styles.alignCenter, marginBottom: '20px' }}>
          <h2 style={{ margin: 0 }}>معاينة الفاتورة</h2>
          <button 
            onClick={onClose}
            style={{ ...styles.button, ...styles.buttonDanger, padding: '5px 10px' }}
          >
            ✕
          </button>
        </div>
        
        <div style={{ 
          fontFamily: "'Courier New', monospace",
          fontSize: '12px',
          padding: '20px',
          backgroundColor: '#f9f9f9',
          borderRadius: '5px',
          border: '1px solid #ddd'
        }}>
          {/* Receipt Preview */}
          <div dangerouslySetInnerHTML={{ __html: generateReceiptHTML() }} />
        </div>
        
        <div style={{ ...styles.flex, gap: '10px', marginTop: '20px' }}>
          <button 
            onClick={printReceipt}
            style={{ ...styles.button, ...styles.buttonPrimary, flex: 1 }}
          >
            🖨️ {t('printReceipt')}
          </button>
          <button 
            onClick={() => {
              // Save as PDF or image
              const receiptHTML = generateReceiptHTML();
              const blob = new Blob([receiptHTML], { type: 'text/html' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `receipt-${sale.saleNumber}.html`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            style={{ ...styles.button, flex: 1 }}
          >
            💾 حفظ
          </button>
        </div>
        
        <div style={{ marginTop: '15px', fontSize: '12px', color: '#666', textAlign: 'center' }}>
          ملاحظة: تأكد من اتصال الطابعة واستخدام ورق حراري مقاس 80مم
        </div>
      </div>
    </div>
  );
};

export default ReceiptPrinter;