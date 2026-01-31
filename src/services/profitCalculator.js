import { PROFIT_TYPES } from '../utils/constants';

export class ProfitCalculator {
  constructor(defaultSettings = {}) {
    this.defaultProfitPercentage = defaultSettings.defaultProfitPercentage || 30;
    this.currency = defaultSettings.currency || 'ريال';
  }

  // Calculate selling price based on profit type
  calculateSellingPrice(costPrice, profitType, profitValue) {
    if (!costPrice || costPrice <= 0) {
      throw new Error('سعر التكلفة يجب أن يكون أكبر من صفر');
    }

    switch (profitType) {
      case PROFIT_TYPES.FIXED:
        return this.calculateFixedProfit(costPrice, profitValue);
      
      case PROFIT_TYPES.PERCENTAGE:
        return this.calculatePercentageProfit(costPrice, profitValue);
      
      case PROFIT_TYPES.SPECIFIC:
        return this.calculateSpecificPrice(profitValue);
      
      default:
        return this.calculateDefaultProfit(costPrice);
    }
  }

  // Calculate profit amount
  calculateProfitAmount(costPrice, sellingPrice) {
    return sellingPrice - costPrice;
  }

  // Calculate profit percentage
  calculateProfitPercentage(costPrice, sellingPrice) {
    if (costPrice <= 0) return 0;
    return ((sellingPrice - costPrice) / costPrice) * 100;
  }

  // Calculate with fixed profit amount
  calculateFixedProfit(costPrice, profitAmount) {
    return parseFloat(costPrice) + parseFloat(profitAmount);
  }

  // Calculate with percentage profit
  calculatePercentageProfit(costPrice, percentage) {
    return parseFloat(costPrice) * (1 + parseFloat(percentage) / 100);
  }

  // Use specific selling price
  calculateSpecificPrice(sellingPrice) {
    return parseFloat(sellingPrice);
  }

  // Calculate with default percentage
  calculateDefaultProfit(costPrice) {
    return this.calculatePercentageProfit(costPrice, this.defaultProfitPercentage);
  }

  // Auto-calculate profit value based on type
  autoCalculateProfitValue(costPrice, sellingPrice, profitType) {
    switch (profitType) {
      case PROFIT_TYPES.FIXED:
        return sellingPrice - costPrice;
      
      case PROFIT_TYPES.PERCENTAGE:
        return ((sellingPrice - costPrice) / costPrice) * 100;
      
      case PROFIT_TYPES.SPECIFIC:
        return sellingPrice;
      
      default:
        return this.defaultProfitPercentage;
    }
  }

  // Validate profit calculation
  validateProfitCalculation(costPrice, sellingPrice) {
    const errors = [];
    
    if (costPrice <= 0) {
      errors.push('سعر التكلفة يجب أن يكون أكبر من صفر');
    }
    
    if (sellingPrice <= 0) {
      errors.push('سعر البيع يجب أن يكون أكبر من صفر');
    }
    
    if (sellingPrice < costPrice) {
      errors.push('سعر البيع أقل من سعر التكلفة');
    }
    
    const profitAmount = sellingPrice - costPrice;
    const profitPercentage = (profitAmount / costPrice) * 100;
    
    return {
      isValid: errors.length === 0,
      errors,
      profitAmount,
      profitPercentage,
      markup: profitPercentage,
      margin: (profitAmount / sellingPrice) * 100
    };
  }

  // Calculate total profit for sale items
  calculateTotalProfit(items) {
    return items.reduce((total, item) => {
      const profit = (item.price - item.costPrice) * item.quantity;
      return total + profit;
    }, 0);
  }

  // Calculate profit by category
  calculateProfitByCategory(items) {
    const profitByCategory = {};
    
    items.forEach(item => {
      const category = item.category || 'غير مصنف';
      const profit = (item.price - item.costPrice) * item.quantity;
      
      if (!profitByCategory[category]) {
        profitByCategory[category] = {
          profit: 0,
          quantity: 0,
          sales: 0
        };
      }
      
      profitByCategory[category].profit += profit;
      profitByCategory[category].quantity += item.quantity;
      profitByCategory[category].sales += item.price * item.quantity;
    });
    
    return profitByCategory;
  }

  // Generate profit report
  generateProfitReport(sales, startDate, endDate) {
    const filteredSales = sales.filter(sale => {
      const saleDate = new Date(sale.createdAt);
      return saleDate >= startDate && saleDate <= endDate;
    });
    
    const report = {
      totalSales: filteredSales.length,
      totalRevenue: 0,
      totalCost: 0,
      totalProfit: 0,
      averageProfitMargin: 0,
      byDay: {},
      byCategory: {},
      topProducts: []
    };
    
    filteredSales.forEach(sale => {
      const saleDate = new Date(sale.createdAt).toISOString().split('T')[0];
      
      if (!report.byDay[saleDate]) {
        report.byDay[saleDate] = {
          revenue: 0,
          profit: 0,
          sales: 0
        };
      }
      
      report.byDay[saleDate].revenue += sale.total;
      report.byDay[saleDate].sales += 1;
      
      // Calculate profit for each item
      sale.items.forEach(item => {
        const itemProfit = (item.price - item.costPrice) * item.quantity;
        
        report.totalRevenue += item.price * item.quantity;
        report.totalCost += item.costPrice * item.quantity;
        report.totalProfit += itemProfit;
        report.byDay[saleDate].profit += itemProfit;
        
        // By category
        const category = item.category || 'غير مصنف';
        if (!report.byCategory[category]) {
          report.byCategory[category] = {
            revenue: 0,
            profit: 0,
            quantity: 0
          };
        }
        
        report.byCategory[category].revenue += item.price * item.quantity;
        report.byCategory[category].profit += itemProfit;
        report.byCategory[category].quantity += item.quantity;
        
        // Track top products
        const existingProduct = report.topProducts.find(p => p.productId === item.productId);
        if (existingProduct) {
          existingProduct.quantity += item.quantity;
          existingProduct.profit += itemProfit;
          existingProduct.revenue += item.price * item.quantity;
        } else {
          report.topProducts.push({
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            profit: itemProfit,
            revenue: item.price * item.quantity
          });
        }
      });
    });
    
    // Calculate averages
    report.averageProfitMargin = report.totalRevenue > 0 
      ? (report.totalProfit / report.totalRevenue) * 100 
      : 0;
    
    // Sort top products
    report.topProducts.sort((a, b) => b.profit - a.profit);
    report.topProducts = report.topProducts.slice(0, 10);
    
    return report;
  }

  // Format profit for display
  formatProfit(amount, language = 'ar') {
    const formattedAmount = new Intl.NumberFormat(
      language === 'ar' ? 'ar-SA' : 'en-US',
      { 
        minimumFractionDigits: 2,
        maximumFractionDigits: 2 
      }
    ).format(amount);
    
    if (language === 'ar') {
      // Convert to Arabic numbers
      return formattedAmount.replace(/[0-9]/g, (digit) => 
        String.fromCharCode(digit.charCodeAt(0) + 1584)
      ) + ' ' + this.currency;
    }
    
    return this.currency + ' ' + formattedAmount;
  }
}

// Export default instance
export const profitCalculator = new ProfitCalculator();