// utils/storeConfigHelper.js
// Helper functions for StoreConfig initialization and management

import StoreConfig from '../models/StoreConfig.js';

/**
 * Creates a default StoreConfig for a new store
 * @param {ObjectId} storeId - The store's MongoDB ObjectId
 * @returns {Promise<StoreConfig>} The created StoreConfig document
 */
export const createDefaultStoreConfig = async (storeId) => {
    try {
        // Check if config already exists
        const existingConfig = await StoreConfig.findOne({ storeId });
        
        if (existingConfig) {
            console.log(`StoreConfig already exists for store: ${storeId}`);
            return existingConfig;
        }

        // Create default configuration
        const storeConfig = new StoreConfig({
            storeId,
            defaultMargin: 15, // 15% default margin
            categoryMargins: new Map(),
            features: {
                globalCatalogEnabled: true,
                smartReceiveEnabled: true,
                autoMarginEnabled: true,
                autoBatchEnabled: true,
                barcodeScanningEnabled: false,
            },
        });

        await storeConfig.save();
        console.log(`✅ Created default StoreConfig for store: ${storeId}`);
        
        return storeConfig;
    } catch (error) {
        console.error(`❌ Failed to create StoreConfig for store ${storeId}:`, error.message);
        throw error;
    }
};

/**
 * Gets or creates StoreConfig for a store
 * @param {ObjectId} storeId - The store's MongoDB ObjectId
 * @returns {Promise<StoreConfig>} The StoreConfig document
 */
export const getOrCreateStoreConfig = async (storeId) => {
    try {
        let storeConfig = await StoreConfig.findOne({ storeId });
        
        if (!storeConfig) {
            storeConfig = await createDefaultStoreConfig(storeId);
        }
        
        return storeConfig;
    } catch (error) {
        console.error(`❌ Failed to get/create StoreConfig for store ${storeId}:`, error.message);
        throw error;
    }
};

/**
 * Updates margin configuration for a store
 * @param {ObjectId} storeId - The store's MongoDB ObjectId
 * @param {Number} defaultMargin - Default margin percentage (optional)
 * @param {Object} categoryMargins - Category-specific margins (optional)
 * @returns {Promise<StoreConfig>} The updated StoreConfig document
 */
export const updateMarginConfig = async (storeId, defaultMargin = null, categoryMargins = null) => {
    try {
        const storeConfig = await getOrCreateStoreConfig(storeId);
        
        if (defaultMargin !== null) {
            storeConfig.defaultMargin = defaultMargin;
        }
        
        if (categoryMargins !== null) {
            // Merge category margins
            for (const [category, margin] of Object.entries(categoryMargins)) {
                storeConfig.categoryMargins.set(category, margin);
            }
        }
        
        await storeConfig.save();
        console.log(`✅ Updated margin config for store: ${storeId}`);
        
        return storeConfig;
    } catch (error) {
        console.error(`❌ Failed to update margin config for store ${storeId}:`, error.message);
        throw error;
    }
};

/**
 * Gets the margin percentage for a specific category
 * @param {ObjectId} storeId - The store's MongoDB ObjectId
 * @param {String} category - The medicine category
 * @returns {Promise<Number>} The margin percentage to use
 */
export const getMarginForCategory = async (storeId, category) => {
    try {
        const storeConfig = await getOrCreateStoreConfig(storeId);
        
        // Check if category-specific margin exists
        if (storeConfig.categoryMargins.has(category)) {
            return storeConfig.categoryMargins.get(category);
        }
        
        // Return default margin
        return storeConfig.defaultMargin;
    } catch (error) {
        console.error(`❌ Failed to get margin for category ${category}:`, error.message);
        // Return default 15% on error
        return 15;
    }
};
