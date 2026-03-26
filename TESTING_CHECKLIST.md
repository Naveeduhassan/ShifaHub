# Medicine Onboarding Optimization - Testing Checklist

## Test Environment Setup
- ✅ Backend server running on port 5000
- ✅ MongoDB connected successfully
- ⏳ Frontend server (needs to be started separately)

## Phase 1: Global Catalog Auto-Fill

### Test 1.1: Enhanced Catalog Search Endpoint
**Endpoint:** `GET /api/medicine/catalog-search?query=panadol&includeGlobal=true`

**Expected Results:**
- Returns results from both store and global catalog
- Each result has `source` field ('store' or 'global')
- Results include: name, genericName, manufacturer, medicineCode, category, gst, advanceTax, saleTax
- Response time < 500ms

**Test Steps:**
```bash
# Using curl or Postman
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "http://localhost:5000/api/medicine/catalog-search?query=panadol&includeGlobal=true"
```

### Test 1.2: Quick Add Modal Integration
**Location:** Frontend - MedicineList.jsx

**Test Steps:**
1. Navigate to Medicines page
2. Click "Add Medicine" button
3. Start typing in the search field (e.g., "panadol")
4. Verify dropdown shows results with "Store" and "Global" badges
5. Select a catalog item
6. Verify 8 fields are locked and pre-filled:
   - Name
   - Generic Name
   - Manufacturer
   - Medicine Code
   - Category
   - GST
   - Advance Tax
   - Sale Tax
7. Verify only 5 fields are editable:
   - Batch Number (optional)
   - Expiry Date
   - Quantity
   - Purchase Price
   - Sale Price
8. Submit the form
9. Verify medicine is created successfully

**Expected Results:**
- ✅ Search works with debouncing (500ms)
- ✅ Catalog items auto-fill locked fields
- ✅ Manual entry option available
- ✅ Validation works for batch-specific fields

---

## Phase 2: Smart Receive Workflow

### Test 2.1: Smart Receive Page Access
**Location:** Frontend - /dashboard/smart-receive

**Test Steps:**
1. Check sidebar navigation
2. Verify "Smart Receive" link appears under "Inventory Operations"
3. Click the link
4. Verify page loads successfully

**Expected Results:**
- ✅ Navigation link visible with PackageCheck icon
- ✅ Page accessible with manage_medicines permission
- ✅ Page shows invoice header section

### Test 2.2: Duplicate Invoice Detection
**Endpoint:** `GET /api/medicine/check-duplicate-invoice?supplierId=XXX&invoiceNumber=INV-001`

**Test Steps:**
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "http://localhost:5000/api/medicine/check-duplicate-invoice?supplierId=SUPPLIER_ID&invoiceNumber=TEST-001"
```

**Expected Results:**
- Returns `{ exists: false }` for new invoice
- Returns `{ exists: true, date: "...", invoiceNumber: "..." }` for duplicate

### Test 2.3: Invoice Grid Functionality
**Location:** Frontend - InvoiceGrid.jsx component

**Test Steps:**
1. On Smart Receive page, select a supplier
2. Enter invoice number
3. In the grid:
   - Search for an item in the first row
   - Verify dropdown shows Store/Global badges
   - Select an item
   - Enter quantity (e.g., 50)
   - Enter purchase price (e.g., 100)
   - Verify sale price is auto-calculated
   - Enter expiry date
4. Verify subtotal calculates automatically
5. Add another row by pressing Tab on last field
6. Verify total amount updates
7. Delete a row
8. Verify total recalculates

**Expected Results:**
- ✅ Item search works with dual-source
- ✅ Sale price auto-calculates from purchase price
- ✅ Subtotals calculate correctly (Qty × Purchase Price)
- ✅ Total amount updates in real-time
- ✅ Keyboard navigation works (Tab, Enter)
- ✅ Row deletion works

### Test 2.4: Invoice Finalization
**Endpoint:** `POST /api/medicine/finalize-invoice`

**Test Steps:**
1. Fill out complete invoice with 2-3 items
2. Mix of store items and global catalog items
3. Leave some batch numbers empty (to test auto-generation)
4. Click "Finalize Invoice"
5. Wait for processing
6. Verify success message with summary

**Expected Results:**
- ✅ Transaction completes successfully
- ✅ New medicines created from global catalog
- ✅ Batches injected into existing medicines
- ✅ Batch numbers auto-generated when empty
- ✅ Purchase record created
- ✅ Supplier ledger updated
- ✅ Summary shows: items added, new medicines, batches injected, total amount
- ✅ Processing time < 5 seconds for 50 items

---

## Phase 3: Intelligent Defaults

### Test 3.1: Margin Calculator Endpoint
**Endpoint:** `GET /api/medicine/suggested-price?purchasePrice=100&category=Tablet`

**Test Steps:**
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "http://localhost:5000/api/medicine/suggested-price?purchasePrice=100&category=Tablet"
```

**Expected Results:**
- Returns `{ suggestedPrice: 115 }` (or based on configured margin)
- Calculation: purchasePrice × (1 + margin%)
- Uses category-specific margin if configured
- Falls back to default margin (15%)

### Test 3.2: Margin Calculator in Quick Add Modal
**Location:** Frontend - MedicineList.jsx

**Test Steps:**
1. Open Add Medicine modal
2. Select a catalog item or enter manually
3. Enter purchase price (e.g., 100)
4. Wait briefly (API call)
5. Verify sale price is auto-populated
6. Verify margin percentage badge shows
7. Manually change sale price
8. Verify manual override works

**Expected Results:**
- ✅ Sale price auto-populates when purchase price entered
- ✅ Margin badge shows calculated percentage
- ✅ User can override suggested price
- ✅ Works for both catalog and manual entry

### Test 3.3: Margin Calculator in Invoice Grid
**Location:** Frontend - InvoiceGrid.jsx

**Test Steps:**
1. On Smart Receive page
2. Add an item to the grid
3. Enter purchase price
4. Verify sale price auto-populates
5. Change purchase price
6. Verify sale price updates
7. Manually override sale price
8. Verify override persists

**Expected Results:**
- ✅ Sale price auto-calculates per row
- ✅ Updates when purchase price changes
- ✅ Manual override works
- ✅ Different items can have different margins

### Test 3.4: Batch Number Generator Endpoint
**Endpoint:** `GET /api/medicine/generated-batch-number`

**Test Steps:**
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  "http://localhost:5000/api/medicine/generated-batch-number"
```

**Expected Results:**
- Returns `{ batchNumber: "B-202603-0001" }`
- Format: B-YYYYMM-XXXX
- Sequential number increments
- Unique across entire store

### Test 3.5: Batch Number Auto-Generation in Add Medicine
**Location:** Backend - addMedicine function

**Test Steps:**
1. Add a medicine via API or UI
2. Leave batch number field empty
3. Submit
4. Check created medicine
5. Verify batch number was auto-generated

**Expected Results:**
- ✅ Batch number follows format B-YYYYMM-XXXX
- ✅ Unique and sequential
- ✅ User can still manually enter batch number

### Test 3.6: Batch Number Auto-Generation in Invoice
**Location:** Backend - finalizeInvoice function

**Test Steps:**
1. Create invoice with items
2. Leave batch numbers empty for some items
3. Finalize invoice
4. Check created medicines/batches
5. Verify batch numbers were auto-generated

**Expected Results:**
- ✅ All items have batch numbers
- ✅ Auto-generated numbers follow format
- ✅ No duplicate batch numbers
- ✅ Transaction succeeds

### Test 3.7: Bulk Catalog Import
**Endpoint:** `POST /api/medicine/catalog/import-company`

**Test Steps:**
```bash
curl -X POST -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"globalCompanyId": "COMPANY_ID"}' \
  "http://localhost:5000/api/medicine/catalog/import-company"
```

**Expected Results:**
- ✅ Medicines created with empty batches array
- ✅ totalStock = 0
- ✅ All catalog fields populated
- ✅ globalMedicineId linked
- ✅ Processing time < 10 seconds for 100 items
- ✅ Summary message shows count

---

## Integration Tests

### Test 4.1: End-to-End Quick Add Flow
**Complete workflow test**

**Test Steps:**
1. Navigate to Medicines page
2. Click "Add Medicine"
3. Search for "panadol" in catalog
4. Select a global catalog item
5. Verify fields auto-fill
6. Leave batch number empty
7. Enter purchase price: 100
8. Verify sale price auto-calculates to ~115
9. Enter quantity: 50
10. Enter expiry date: 1 year from now
11. Submit
12. Verify medicine created with:
    - Auto-generated batch number
    - Correct stock calculation
    - Suggested sale price

**Expected Results:**
- ✅ Complete flow works without errors
- ✅ All auto-calculations work
- ✅ Medicine appears in list

### Test 4.2: End-to-End Smart Receive Flow
**Complete workflow test**

**Test Steps:**
1. Navigate to Smart Receive page
2. Select supplier
3. Enter invoice number
4. Add 3 items to grid:
   - 1 existing store item
   - 2 new items from global catalog
5. Leave batch numbers empty
6. Enter quantities and prices
7. Verify sale prices auto-calculate
8. Verify subtotals and total calculate
9. Click "Finalize Invoice"
10. Wait for success message
11. Navigate to Medicines page
12. Verify new medicines appear
13. Check existing medicine has new batch
14. Navigate to Supplier Ledger
15. Verify ledger entry created

**Expected Results:**
- ✅ Complete flow works without errors
- ✅ All calculations correct
- ✅ Transaction atomic (all or nothing)
- ✅ All records created correctly

### Test 4.3: Bulk Import + Smart Receive Flow
**Complete workflow test**

**Test Steps:**
1. Import medicines from a company (e.g., GSK)
2. Verify medicines created with empty stock
3. Navigate to Smart Receive
4. Create invoice with imported medicines
5. Add stock via invoice
6. Verify stock updated correctly

**Expected Results:**
- ✅ Bulk import creates medicines ready for receiving
- ✅ Smart Receive can add stock to imported medicines
- ✅ Complete workflow seamless

---

## Performance Tests

### Test 5.1: Catalog Search Performance
**Target:** < 500ms response time

**Test Steps:**
1. Make 10 consecutive search requests
2. Measure response times
3. Calculate average

**Expected Results:**
- ✅ Average response time < 500ms
- ✅ No timeouts
- ✅ Consistent performance

### Test 5.2: Invoice Finalization Performance
**Target:** < 5 seconds for 50 items

**Test Steps:**
1. Create invoice with 50 items
2. Measure processing time
3. Verify success

**Expected Results:**
- ✅ Processing time < 5 seconds
- ✅ All items processed correctly
- ✅ No memory issues

### Test 5.3: Bulk Import Performance
**Target:** < 10 seconds for 100 items

**Test Steps:**
1. Import 100 medicines from company
2. Measure processing time
3. Verify all created

**Expected Results:**
- ✅ Processing time < 10 seconds
- ✅ All medicines created
- ✅ No errors

---

## Error Handling Tests

### Test 6.1: Validation Errors
**Test Steps:**
1. Try to add medicine with invalid data:
   - Empty required fields
   - Expiry date in past
   - Negative quantity
   - Sale price < purchase price
2. Verify error messages display
3. Verify form doesn't submit

**Expected Results:**
- ✅ Inline error messages show
- ✅ Form submission blocked
- ✅ User data preserved

### Test 6.2: Duplicate Batch Number
**Test Steps:**
1. Add medicine with batch number "TEST-001"
2. Try to add another medicine with same batch number
3. Verify error message

**Expected Results:**
- ✅ Error: "Batch number already exists"
- ✅ Transaction rolled back
- ✅ No partial data created

### Test 6.3: Transaction Rollback
**Test Steps:**
1. Create invoice with invalid data in middle
2. Submit
3. Verify error message
4. Check database
5. Verify no partial records created

**Expected Results:**
- ✅ Error message displayed
- ✅ No medicines created
- ✅ No batches added
- ✅ No purchase record
- ✅ No ledger entry

---

## Browser Compatibility Tests

### Test 7.1: Chrome/Edge
- ✅ All features work
- ✅ UI renders correctly
- ✅ No console errors

### Test 7.2: Firefox
- ✅ All features work
- ✅ UI renders correctly
- ✅ No console errors

### Test 7.3: Mobile Responsive
- ✅ Sidebar navigation works
- ✅ Forms usable on mobile
- ✅ Grid scrolls horizontally

---

## Security Tests

### Test 8.1: Permission Checks
**Test Steps:**
1. Try to access Smart Receive without manage_medicines permission
2. Verify access denied

**Expected Results:**
- ✅ Unauthorized users blocked
- ✅ Proper error message

### Test 8.2: Input Sanitization
**Test Steps:**
1. Try to inject SQL/NoSQL in search fields
2. Try XSS in text fields
3. Verify inputs sanitized

**Expected Results:**
- ✅ No injection attacks work
- ✅ Inputs properly escaped

---

## Summary

### Critical Tests (Must Pass)
- [ ] Authentication
- [ ] Enhanced Catalog Search
- [ ] Margin Calculator
- [ ] Batch Number Generator
- [ ] Add Medicine with Auto-Batch
- [ ] Invoice Finalization
- [ ] Transaction Rollback

### Important Tests (Should Pass)
- [ ] Duplicate Invoice Detection
- [ ] Bulk Import
- [ ] Performance Tests
- [ ] Error Handling

### Nice to Have Tests (Can Skip for MVP)
- [ ] Browser Compatibility
- [ ] Mobile Responsive
- [ ] Security Tests (if already covered elsewhere)

---

## Test Results

**Date:** _____________
**Tester:** _____________
**Environment:** _____________

**Overall Status:** ⏳ Pending / ✅ Passed / ❌ Failed

**Notes:**
_____________________________________________
_____________________________________________
_____________________________________________
