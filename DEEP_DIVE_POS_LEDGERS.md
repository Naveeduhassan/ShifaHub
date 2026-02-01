# Technical Deep-Dive: POS & Ledger Architecture
**Version:** 2.0 (Automation & Data Integrity Specification)
**Purpose:** Source material for "How It Works" & "Architecture" videos.
**Focus:** Granular Workflows, Data Schemas, and Automation Logic.

---

## 🏗️ 1. POS System Architecture (The "Zero-Lag" Engine)

### A. Frontend State Machine (React)
The POS runs on a local state management system extended to handle multi-tasking.

*   **State Model:**
    1.  **Idle:** Waiting for input (Search bar focused).
    2.  **Active Transaction:** Items in cart, calculating totals in real-time.
    3.  **Payment Mode:** Modal open, listening for "Enter" key to finalize.
    4.  **Suspended State (Draft Mode):** *Improvement:* Active transaction state is "frozen" and pushed to a `drafts[]` array in memory. This allows the cashier to serve a new customer while preserving the previous bill's data.

### B. Automated FIFO & Batch Logic (The "Expiry Sentinel")
*   **Goal:** Prioritize batches with the nearest expiry date.
*   **Data Structure:**
    *   `batchId`: Unique identifier (e.g., `BATCH-2026-X`).
    *   `expiryDate`: ISO Date format.
    *   `originalPrice`: Identifying cost.
    *   `currentPrice`: Selling price at time of transaction.
*   **Logic:** Frontend automatically sorts batches by `expiryDate` ASC.

### C. Backend Transaction Logic (Atomic)
When a user clicks "Complete Sale", the backend performs an **Atomic Transaction** (all-or-nothing).

1.  **Step 1: Stock Validation:** Server checks `Medicine.batches` to ensure requested quantity exists.
2.  **Step 2: Batch Deduction:** Specific batches are decremented.
3.  **Step 3: Security Guardrails:** 
    *   **Immutable Audit Logs:** Any price override (e.g., selling below cost) triggers a `SECURITY_ALERT` log.
    *   **Invoice Deletion:** Cannot be truly deleted; flagged as `voided` for tracking.

### D. Returns Logic (Smart Returns)
*   **Input:** Invoice ID or QR Code Scan.
*   **Automated Action:** 
    *   System fetches original `Sale`.
    *   Restores stock to **Original Batch ID** (maintaining expiry tracking).
    *   Reverses revenue from `todaySales`.

---

## 📒 2. Ledger Architecture (Khata 2.0)

### A. Customer Ledger (Accounts Receivable)
*   **Automated Credit Checks:**
    *   **Logic:** `IF (currentBalance + newBill) > creditLimit THEN THROW LimitExceededError`.
    *   **Action:** Cashier must get Owner PIN override or ask for cash.
*   **Data Model:**
    *   `currentBalance`: Float (Real-time debt).
    *   `creditLimit`: Float (Risk Cap).
    *   `trustScore`: Int (Calculated based on payment timeliness).
    *   `transactionHistory[]`: Immutable array of objects `{ type: 'debt' | 'payment', amount, timestamp }`.
*   **Recovery Automation:**
    *   System generates **Statement Receipts** showing: `Previous Balance` -> `Amount Paid` -> `New Balance`.

### B. Supplier Ledger (Accounts Payable)
*   **Procurement Automation (PO Builder):**
    *   Links Ledger to Inventory. `IF `stock < minStock` THEN suggest re-order from `preferredSupplier`.
*   **Average Costing Logic:**
    *   **In-warding:** When new stock arrives, system creates a new batch.
    *   **Calculation:** Updates `Weighted Average Cost` (Old Stock Value + New Stock Value / Total Qty) to ensure accurate Profit Margins.
*   **Out-warding (Returns):** 
    *   Removing expired stock automatically decreases `supplierBalance`, ensuring you don't pay for what you can't sell.

---

## 📊 3. Essential Data Specifications
To ensure data integrity, the system mandates the following schema fields:

### Inventory Data
*   `medicineId`: ObjectId.
*   `salt/genericName`: String (e.g., "Paracetamol").
*   `batchNumber`: String.
*   `expiryDate`: ISO Date.
*   `purchasePrice`: Float (Cost).
*   `salePrice`: Float (Retail).

### Transaction Data
*   `invoiceID`: Unique String (e.g., `INV-10023`).
*   `timestamp`: UTC Date.
*   `staffID`: Reference to User.
*   `paymentStatus`: Enum [`Paid`, `Pending`, `Partial`].
*   `paymentMethod`: Enum [`Cash`, `Credit`, `Digital`].

### Financial Data
*   `GlobalCOGS`: Cost of Goods Sold (Dynamic Sum).
*   **Real-Time Net Profit:** `TotalSales - (GlobalCOGS + OperatingExpenses)`.

---

## 🤖 4. Workload Reduction Architecture ("Smart" Strategies)

### ONE: One-Click Global Catalog Import
*   **Architecture:** `StoreInventory` collection syncs with `GlobalMasterCatalog`.
*   **Benefit:** Seeds inventory with 15,000+ items (Salts, Categories) instantly.

### TWO: Offline Synchronization
*   **Tech Stack:** `IndexedDB` (Browser) + `ServiceWorker`.
*   **Workflow:**
    1.  Internet Down -> Save to `local_queue`.
    2.  Internet Up -> Background Sync pushes to Server.
    3.  **Result:** No manual "catch-up" data entry required.

### THREE: Expiry Sentinel
*   **Logic:** Background Cron Job checks `batches.expiryDate`.
*   **Action:** Flags items entering "Warning Zone" (3-6 months), allowing proactive "Clearance".

---

*© 2026 ShifaHub Technologies. Engineering the future of pharmacy management.*
