import Medicine from '../models/Medicine.js';

/**
 * Generate a unique batch number for a medicine
 * Format: B-YYYYMM-XXXX where YYYY is year, MM is month, XXXX is sequential 4-digit number
 * @param {String} medicineId - The medicine ID (optional, for existing medicines)
 * @param {String} storeId - The store ID
 * @param {Date} date - The date to use for batch number generation (defaults to current date)
 * @returns {Promise<String>} - The generated batch number
 */
export const generateBatchNumber = async (medicineId, storeId, date = new Date()) => {
  try {
    if (!storeId) {
      throw new Error('Store ID is required');
    }

    // Format: B-YYYYMM
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const prefix = `B-${year}${month}`;

    // Find all batch numbers with this prefix in the store
    const medicines = await Medicine.find({
      storeId,
      'batches.batchNumber': { $regex: `^${prefix}`, $options: 'i' }
    }).select('batches.batchNumber');

    // Extract sequential numbers
    const existingNumbers = [];
    medicines.forEach(med => {
      med.batches.forEach(batch => {
        if (batch.batchNumber.startsWith(prefix)) {
          const parts = batch.batchNumber.split('-');
          if (parts.length === 3) {
            const num = parseInt(parts[2], 10);
            if (!isNaN(num)) {
              existingNumbers.push(num);
            }
          }
        }
      });
    });

    // Find next sequential number
    let nextNumber = 1;
    if (existingNumbers.length > 0) {
      nextNumber = Math.max(...existingNumbers) + 1;
    }

    // Format as 4-digit number
    const sequentialPart = String(nextNumber).padStart(4, '0');

    return `${prefix}-${sequentialPart}`;
  } catch (error) {
    console.error('Error generating batch number:', error);
    throw error;
  }
};

