/**
 * Property-Based Tests for Margin Calculator Service
 * Feature: medicine-onboarding-optimization
 * 
 * These tests verify universal properties that should hold true across
 * all valid inputs using randomized testing with fast-check.
 */

import fc from 'fast-check';
import { calculateSuggestedPrice } from '../../services/marginCalculatorService.js';
import StoreConfig from '../../models/StoreConfig.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;

// Setup in-memory MongoDB for testing
beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

// Clean up after each test
afterEach(async () => {
  await StoreConfig.deleteMany({});
});

/**
 * Property 31: Margin Calculator Formula
 * 
 * **Validates: Requirements 10.1, 10.3, 10.4**
 * 
 * For any valid purchase price and margin percentage, the calculated sale price 
 * SHALL equal purchasePrice × (1 + marginPercent / 100) rounded to 2 decimal places.
 */
describe('Property 31: Margin Calculator Formula', () => {
  test('calculated sale price equals formula for any valid inputs', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.float({ min: 0.01, max: 10000, noNaN: true, noDefaultInfinity: true }), // purchase price
        fc.float({ min: 0, max: 100, noNaN: true, noDefaultInfinity: true }), // margin percentage
        fc.hexaString({ minLength: 24, maxLength: 24 }), // storeId
        async (purchasePrice, marginPercent, storeIdHex) => {
          // Create a store config with the margin percentage
          const storeId = new mongoose.Types.ObjectId(storeIdHex);
          await StoreConfig.create({
            storeId,
            defaultMargin: marginPercent,
            categoryMargins: new Map(),
          });

          // Calculate expected sale price using the formula
          const expected = Math.round(purchasePrice * (1 + marginPercent / 100) * 100) / 100;

          // Call the service
          const actual = await calculateSuggestedPrice(purchasePrice, null, storeId.toString());

          // Verify the result matches the formula
          expect(actual).toBe(expected);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('rounding to 2 decimal places is correct', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.float({ min: 0.01, max: 10000, noNaN: true, noDefaultInfinity: true }),
        fc.float({ min: 0, max: 100, noNaN: true, noDefaultInfinity: true }),
        fc.hexaString({ minLength: 24, maxLength: 24 }),
        async (purchasePrice, marginPercent, storeIdHex) => {
          const storeId = new mongoose.Types.ObjectId(storeIdHex);
          await StoreConfig.create({
            storeId,
            defaultMargin: marginPercent,
          });

          const result = await calculateSuggestedPrice(purchasePrice, null, storeId.toString());

          // Verify result has at most 2 decimal places
          const decimalPlaces = (result.toString().split('.')[1] || '').length;
          expect(decimalPlaces).toBeLessThanOrEqual(2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Property 32: Category-Specific Margin Override
 * 
 * **Validates: Requirements 10.7**
 * 
 * For any store with category-specific margins configured, when calculating price 
 * for that category, the system SHALL use the category-specific margin instead of 
 * the default margin.
 */
describe('Property 32: Category-Specific Margin Override', () => {
  test('category-specific margin overrides default margin', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.float({ min: 0.01, max: 10000, noNaN: true, noDefaultInfinity: true }), // purchase price
        fc.float({ min: 0, max: 100, noNaN: true, noDefaultInfinity: true }), // default margin
        fc.float({ min: 0, max: 100, noNaN: true, noDefaultInfinity: true }), // category margin
        fc.constantFrom('Antibiotics', 'Pain Relief', 'Vitamins', 'Cardiac', 'Diabetes'), // category
        fc.hexaString({ minLength: 24, maxLength: 24 }), // storeId
        async (purchasePrice, defaultMargin, categoryMargin, category, storeIdHex) => {
          // Ensure category margin is different from default to make test meaningful
          fc.pre(Math.abs(categoryMargin - defaultMargin) > 0.01);

          const storeId = new mongoose.Types.ObjectId(storeIdHex);
          
          // Create store config with both default and category-specific margin
          const categoryMargins = new Map();
          categoryMargins.set(category, categoryMargin);
          
          await StoreConfig.create({
            storeId,
            defaultMargin,
            categoryMargins,
          });

          // Calculate expected price using category-specific margin
          const expectedWithCategoryMargin = Math.round(
            purchasePrice * (1 + categoryMargin / 100) * 100
          ) / 100;

          // Calculate expected price using default margin
          const expectedWithDefaultMargin = Math.round(
            purchasePrice * (1 + defaultMargin / 100) * 100
          ) / 100;

          // Call service with category
          const actualWithCategory = await calculateSuggestedPrice(
            purchasePrice,
            category,
            storeId.toString()
          );

          // Call service without category (should use default)
          const actualWithoutCategory = await calculateSuggestedPrice(
            purchasePrice,
            null,
            storeId.toString()
          );

          // Verify category-specific margin is used when category is provided
          expect(actualWithCategory).toBe(expectedWithCategoryMargin);
          
          // Verify default margin is used when category is not provided
          expect(actualWithoutCategory).toBe(expectedWithDefaultMargin);
          
          // Verify they are different (proving override works)
          if (Math.abs(categoryMargin - defaultMargin) > 0.01) {
            expect(actualWithCategory).not.toBe(actualWithoutCategory);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('non-configured category uses default margin', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.float({ min: 0.01, max: 10000, noNaN: true, noDefaultInfinity: true }),
        fc.float({ min: 0, max: 100, noNaN: true, noDefaultInfinity: true }),
        fc.constantFrom('Antibiotics', 'Pain Relief', 'Vitamins', 'Cardiac', 'Diabetes'),
        fc.hexaString({ minLength: 24, maxLength: 24 }),
        async (purchasePrice, defaultMargin, category, storeIdHex) => {
          const storeId = new mongoose.Types.ObjectId(storeIdHex);
          
          // Create store config with default margin but NO category-specific margins
          await StoreConfig.create({
            storeId,
            defaultMargin,
            categoryMargins: new Map(), // empty
          });

          const expectedWithDefault = Math.round(
            purchasePrice * (1 + defaultMargin / 100) * 100
          ) / 100;

          // Call service with category that has no specific margin configured
          const actual = await calculateSuggestedPrice(
            purchasePrice,
            category,
            storeId.toString()
          );

          // Should use default margin
          expect(actual).toBe(expectedWithDefault);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('uses 15% default when no store config exists', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.float({ min: 0.01, max: 10000, noNaN: true, noDefaultInfinity: true }),
        fc.hexaString({ minLength: 24, maxLength: 24 }),
        async (purchasePrice, storeIdHex) => {
          const storeId = new mongoose.Types.ObjectId(storeIdHex);
          
          // Do NOT create a store config - should use 15% default
          const expectedWith15Percent = Math.round(
            purchasePrice * (1 + 15 / 100) * 100
          ) / 100;

          const actual = await calculateSuggestedPrice(
            purchasePrice,
            null,
            storeId.toString()
          );

          expect(actual).toBe(expectedWith15Percent);
        }
      ),
      { numRuns: 100 }
    );
  });
});
