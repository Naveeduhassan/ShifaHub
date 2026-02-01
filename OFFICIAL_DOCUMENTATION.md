# ShifaHub SaaS: The Definitive Master Reference (V3.0)
**Document Status:** Absolute Specification (Enterprise-Grade)  
**Target Audience:** Stakeholders, Developers, Professional Users  
**Version:** 3.0.0 (Smart Strategies & Future Roadmap Expansion)

---

## 🏛️ 1. Platform Vision & Architectural Foundations

### The ShifaHub Manifesto
ShifaHub is not just software; it is a **Digital Ecosystem** designed to professionalize the retail pharmacy sector. It solves the three biggest problems in the industry: **Invisible Expiry (Inventory loss)**, **Disorganized Khata (Financial leakage)**, and **Manual Onboarding (Time loss)**.

### High-Availability Architecture
*   **Logical Multi-Tenancy:** Each `store` is a distinct object in the MongoDB cluster. All sales, medicines, and staff are linked via a `storeId` foreign key.
*   **Middleware Guardrails:** Every request passes through a `maintenanceCheck` and an `authCheck`.
    *   *Maintenance Bypass:* Super Admins hold a permanent bypass token to manage the system during downtime.
*   **Frontend Performance:** Built with React 19 (Vite), utilizing **TanStack Query** for aggressive caching (SWR - Stale-While-Revalidate pattern).

---

## 🛒 2. Module: The Intelligent POS (Transactional Master)
The Point of Sale is the heart of the pharmacy. ShifaHub’s POS is a "Zero-Lag" environment engineered for speed and accuracy.

### Transactional Intelligence & Multi-Billing Optimization
*   **Smart Search (Salt-Aware):** Type `Panadol` or `Paracetamol`. The system searches both brand names and generic formulas. *Pro Tip: Use salt search to find generic alternatives when a brand is out of stock.*
*   **Batch Locking & FIFO Discipline:** 
    *   The system automatically suggests the batch with the **earliest expiry date** first.
    *   **Locking Logic:** Quantities are "reserved" in the UI as soon as they are added to the basket, preventing over-selling during rush hours.
*   **Draft & Hot-Swapping:**
    *   Handle undecided customers without friction.
    *   **Workflow:** Click "Hold/Draft" (or hotkey) to park Customer A, serve Customer B, and resume Customer A instantly. This reduces queue times significantly.
*   **Discount Structures:**
    *   *Fixed Amount:* Rs. 50 off.
    *   *Percentage:* 10% off.
    *   *Item-Level:* Set specific discounts for high-margin products.

### Return & Refund Protocol (RRP)
*   **Integrated Verification:** Returns require a valid Invoice Number or a Barcode scan of the receipt.
*   **Inventory Reconciliation:** Returned items are added back to their *original batch* to ensure expiry accuracy.
*   **Financial Reversal:** If the sale was on credit, the customer's balance is automatically reduced.

---

## 📦 3. Module: Inventory & Supply Chain Control
ShifaHub turns "Dead Stock" into "Liquid Cash" through proactive monitoring and smart replenishment.

### Global Catalog & Easy-Import
*   **Master Database:** 15,000+ verified pharmaceutical items.
*   **Strategy:** Move away from manual data entry. Use the "One-Click Import" to seed your inventory from the master database updates.

### Expiry Sentinel & Proactive Clearance
*   **3-Tier Alert System:**
    1.  **Safe Zone (Green):** > 6 months to expiry.
    2.  **Warning Zone (Yellow):** 3-6 months. Triggers a dashboard alert.
    3.  **Critical Zone (Red):** < 3 months. Highlights items in the POS.
*   **Smart Strategy (Clearance Automation):** The system empowers owners to automatically apply "Clearance Discounts" to items in the Critical Zone, turning potential trash into revenue without manual intervention.
*   **Hard Block:** System prevents the sale of items that have passed their `expiryDate`.

### Stock Procurement & Intelligent Replenishment
*   **Low Stock Dashboard:** Visual "Heat Map" of items nearing `minStock`.
*   **Intelligent PO Builder:** Move beyond static lists. The system calculates needs based on **Sales Velocity** (when to buy) vs just Stock Levels (what to buy), enabling Just-In-Time inventory management.

---

## 💰 4. Module: The Unified Ledger (Khata 2.0)
Bridging the gap between traditional paper bookkeeping and modern ERP with streamlined debt recovery.

### Customer Ledger (Accounts Receivable)
*   **Trust Score & Credit Limits:** Set a limit (e.g., Rs. 5,000). If a customer tries to buy more on credit, the POS requires an "Owner Over-ride."
*   **Streamlined Recovery:** 
    *   **Automated Statements:** Generate PDF "Monthly Bills" for credit customers.
    *   **Smart Strategy:** Leverage integrated communication tools to send digital statements to customers, reducing "Khata leakage."
*   **Recovery Tracking:** Log partial payments (e.g., "Customer paid Rs. 2,000 against a Rs. 10,000 debt").

### Supplier Ledger (Accounts Payable)
*   **Payable Aging:** Shows how much you owe GSK, Getz, or local distributors.
*   **Returns to Distributor:** Track items sent back due to near-expiry or damage; system deducts the value from your debt automatically.
*   **Smart Strategy:** Close the supply chain loop by logging "Returns to Distributor" immediately to keep debt figures accurate in real-time.

---

## 🛡️ 5. Module: Super Admin Command Center (The Hub)
The SaaS Owner’s master control panel.

### Governance & Communications
*   **Communication Center:**
    *   **Persistent Global Banner:** A non-dismissible bar at the top for maintenance, payment reminders, or urgent news.
    *   **Broadcasts:** Rich-text news and tutorials for the dashboard.
*   **Subscription Engine:**
    *   **Manual Verification Path:** user uploads a screenshot -> Admin checks EasyPaisa/Bank -> Admin clicks "Approve" -> Feature flags updated instantly.
*   **Platform Maintenance:**
    *   *Maintenance Mode:* A "Global Switch" to lock all 100+ stores simultaneously for server updates, searchable by Super Admin bypass tokens.

---

## 📋 6. Operational Workflows (The "How-To" Bible)

### Workflow A: Onboarding a New Store
1.  **Registry:** Super Admin creates store profile (`Store -> Create`).
2.  **Staffing:** Owner adds a "Cashier" role with restricted permissions.
3.  **Inventory Seed:** Owner imports the "Top 50" fast-moving items from the Global Catalog to skip manual entry.
4.  **Hardware Sync:** Owner plugs in a USB Barcode Scanner (Plug-and-Play).

### Workflow B: The "Golden Sale"
1.  **Staff** checks the "Search Box" (Salt-Aware).
2.  **System** shows "Batch A expiring in 2 months" and "Batch B expiring in 2 years" (FIFO).
3.  **Staff** selects Batch A.
4.  **Checkout:** Staff uses Hotkeys to finalize the sale. System creates a digital invoice with QR code.

---

## 📊 7. Analytical Deep-Dive (Business Intelligence)
*   **Net Profit Calculation:** `(Sales - Tax - Discounts) - (COGS) - (Store Expenses)`.
*   **Staff Efficiency Ledger:** See which employee has the highest sales-per-hour and the fewest returns. *Smart Strategy: Gamify this data to incentivize staff performance.*
*   **Inventory Turnover Ratio:** Identifying which medicines are "sitting on the shelf" for too long vs your overhead costs.

---

## 🔒 8. Technical Resilience & Security
*   **Audit Log (Immutable):** "Honest Record-Keeping". Every price change or invoice deletion is logged. It cannot be deleted by the store owner—only viewed.
*   **Encryption at Rest:** All sensitive patient and financial data is encrypted using AES-256.
*   **Offline Synchronization:** 
    *   Sales are stored in `localStorage` if the network is down.
    *   A background sync worker (Service Worker) pushes data as soon as "Heartbeat" returns.
*   **Automatic Backups:** Daily full snapshots and 6-hour incremental backups to AWS S3 / MongoDB Atlas Cloud.

---

## 🚀 9. Future Roadmap & Smart Recommendations
*Strategic Roadmap for reducing workload and increasing value.*

### Enhanced Supplier Integration
*   **Current:** Tracks "Payable Aging".
*   **Future:** Direct digital communication. Automatically transmit POs to preferred distributors to close the supply chain loop (B2B Marketplace).

### Patient-Centric Evolution
*   **Current:** Focus on Store Operations.
*   **Future:** Medication Reminders for chronic patients (e.g., "Refill Due" SMS for BP/Diabetes meds), adding end-user value.

### Honest Review of Current Capabilities
| Feature | Review | Recommendation for Improvement |
| :--- | :--- | :--- |
| **Sales** | High performance with Offline Sync. | Integrate SMS API add-ons for instant digital receipts. |
| **Returns** | Strong reconciliation logic. | Use Audit Logs to review *why* returns happen (damaged vs wrong item). |
| **Customer Khata** | Excellent Statement Generation. | Use Communication Center to broadcast payment reminders. |
| **Supplier Khata** | Effective Payable Aging. | Automate POs based on 30-day sales velocity to keep stock lean. |

---

*© 2026 ShifaHub Technologies. All rights reserved.*
