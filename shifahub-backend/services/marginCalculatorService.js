import StoreConfig from '../models/StoreConfig.js';

/**
 * Calculate suggested sale price based on purchase price and configured margins
 * @param {Number} purchasePrice - The purchase price of the medicine
 * @param {String} category - The medicine category (e.g., 'Antibiotics', 'Pain Relief')
 * @param {String} storeId - The store ID to fetch configuration for
 * @returns {Promise<Number>} - The suggested sale price rounded to 2 decimal places
 */
export const calculateSuggestedPrice = async (purchasePrice, category, storeId) => {
  try {
    // Validate input
    if (!purchasePrice || purchasePrice <= 0) {
      throw new Error('Purchase price must be a positive number');
    }
    
    if (!storeId) {
      throw new Error('Store ID is required');
    }

    // Fetch store configuration
    const storeConfig = await StoreConfig.findOne({ storeId });
    
    // Determine margin percentage
    let marginPercent = 15; // default fallback
    
    if (storeConfig) {
      // Use default margin from config
      marginPercent = storeConfig.defaultMargin || 15;
      
      // Check for category-specific margin override
      if (category && storeConfig.categoryMargins && storeConfig.categoryMargins.has(category)) {
        marginPercent = storeConfig.categoryMargins.get(category);
      }
    }
    
    // Calculate sale price: purchasePrice × (1 + marginPercentage / 100)
    const salePrice = purchasePrice * (1 + marginPercent / 100);
    
    // Round to 2 decimal places
    return Math.round(salePrice * 100) / 100;
    
  } catch (error) {
    console.error('Error calculating suggested price:', error);
    throw error;
  }
};
