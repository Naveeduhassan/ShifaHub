# ShifaHub SaaS: The Definitive Master Reference (V4.0)
**Document Status:** Absolute Specification (Enterprise-Grade)  
**Target Audience:** Stakeholders, Developers, Professional Users  
**Version:** 4.0.0 (Complete Platform Documentation)

---

## 🏛️ 1. Platform Vision & Architectural Foundations

### The ShifaHub Manifesto
ShifaHub is not just software; it is a **Digital Ecosystem** designed to professionalize the retail pharmacy sector. It solves the three biggest problems in the industry: **Invisible Expiry (Inventory loss)**, **Disorganized Khata (Financial leakage)**, and **Manual Onboarding (Time loss)**.

### High-Availability Architecture
*   **Logical Multi-Tenancy:** Each `store` is a distinct object in the MongoDB cluster. All sales, medicines, and staff are linked via a `storeId` foreign key. No store can access another store's data.
*   **Middleware Pipeline:** Every request passes through a layered security pipeline:
    1.  **Helmet** — HTTP security headers (CSP, CORS, X-Frame-Options).
    2.  **Rate Limiter** — Global: 1000 req/15min. Auth: 15 req/10min (brute-force protection).
    3.  **Mongo Sanitize** — NoSQL injection prevention (custom Express 5 compatible).
    4.  **XSS Clean** — Cross-site scripting prevention.
    5.  **HPP** — HTTP parameter pollution guard.
    6.  **Maintenance Check** — Global maintenance mode gate. Super Admins hold a permanent bypass token.
    7.  **Auth Middleware** — JWT verification + user hydration.
    8.  **Tenant Middleware** — Extracts and validates `storeId` from the authenticated user.
    9.  **Role Check** — Verifies user role (superAdmin, owner, staff).
    10. **Permission Check** — Granular permission validation (e.g., `manage_sales`, `view_reports`).
    11. **Subscription Guard** — Validates that the store's subscription is active and the requested feature is included in the plan.
*   **Frontend Performance:** Built with React 19 (Vite), utilizing **TanStack Query** for aggressive caching (SWR - Stale-While-Revalidate pattern).
*   **Bilingual Support:** Full English + Urdu (RTL) support via `react-i18next`. Store language preference (`en`/`ur`) stored in each Store document.

### Technology Stack
| Layer | Technology |
| :--- | :--- |
| Frontend | React 19 + Vite, TanStack Query, Framer Motion, Lucide Icons, react-i18next |
| Backend | Node.js + Express 5, Mongoose ODM |
| Database | MongoDB Atlas (Replica Set) |
| Auth | JWT (jsonwebtoken), bcryptjs, OTP email verification |
| Email | Nodemailer (SMTP) with pro HTML templates |
| Scheduling | node-cron (4 cron jobs) |
| Security | Helmet, express-rate-limit, hpp, custom mongo-sanitize, custom xss-clean |
| Reports | pdfkit (PDF generation), aggregation pipelines |
| File Upload | Multer |

### Database Models (28 Collections)
| Model | Purpose |
| :--- | :--- |
| `User` | All users (superAdmin, owner, staff, support, finance, admin) |
| `PendingUser` | Users awaiting OTP verification |
| `Store` | Store profiles with 12+ settings groups |
| `Medicine` | Product catalog with batch tracking |
| `Sale` | Completed transactions |
| `Return` | Return/refund transactions |
| `Customer` | Customer records with credit limits |
| `CustomerLedger` | Accounts receivable entries |
| `Supplier` | Supplier/distributor records |
| `SupplierLedger` | Accounts payable entries |
| `Expense` | Store operational expenses |
| `Purchase` | Purchase/procurement records |
| `Subscription` | Active subscription instances |
| `SubscriptionPlan` | Plan definitions (pricing, features, limits) |
| `Payment` | Payment records (manual verification) |
| `Notification` | In-app notification entries |
| `AuditLog` | Immutable action trail |
| `GlobalAnnouncement` | Platform-wide broadcasts |
| `GlobalCompany` | Master pharma company catalog |
| `GlobalMedicine` | Master pharmaceutical database (15,000+ items) |
| `GlobalSettings` | Platform-wide settings (maintenance, marketplace) |
| `MarketplaceAddon` | Optional purchasable add-ons |
| `CustomFeatureRequest` | Store-submitted feature requests |
| `HelpArticle` | Help center knowledge base |
| `FAQ` | Frequently asked questions |
| `ContactMessage` | Contact form submissions |
| `Policy` | Legal documents (terms, privacy, SLA, refund) |
| `Shift` | Staff shift tracking |

---

## 🔐 2. Module: Authentication & Access Control (RBAC)

### Registration Flow
1.  **Owner** fills out the registration form (name, email, password).
2.  Server validates the input (express-validator), checks for duplicate emails.
3.  A **6-digit OTP** is generated and emailed using a branded HTML template.
4.  User is stored in `PendingUser` collection (not `User`) until OTP is verified.
5.  On OTP verification, the `PendingUser` is moved to `User` with `role: 'owner'`.
6.  A **JWT token** is issued with `{ id, role, storeId }` payload (7-day expiry).

### Password Reset
1.  User submits email → a **crypto reset token** is generated (SHA-256 hashed, 1-hour expiry).
2.  A link with the token is emailed. User sets a new password via `/reset-password/:token`.

### Role-Based Access Control (6 Roles)
| Role | Scope | Key Permissions |
| :--- | :--- | :--- |
| `superAdmin` | Platform-wide | Full system access, store management, all analytics |
| `owner` | Their store | All store features, staff management, settings |
| `staff` | Their store | Configurable granular permissions (see below) |
| `support` | Platform | Customer support, contact messages |
| `finance` | Platform | Payment verification, financial reports |
| `admin` | Platform | Administrative tasks |

### Granular Staff Permissions (16 Permission Keys)
| Category | Permission Key | Description |
| :--- | :--- | :--- |
| Basic | `view_dashboard` | View dashboard statistics |
| Inventory | `manage_medicines` | Add, edit, delete medicines and batches |
| Inventory | `view_inventory` | View-only access to inventory |
| Sales | `manage_sales` | Process sales transactions |
| Sales | `manage_returns` | Process return transactions |
| Sales | `void_sales` | Void/cancel sales (sensitive) |
| CRM | `manage_customers` | Manage customer records |
| CRM | `manage_suppliers` | Manage supplier records |
| Reports | `view_reports` | View general business reports |
| Reports | `view_financial_reports` | View profit/loss and financial data |
| Finance | `manage_expenses` | Track and manage store expenses |
| Finance | `export_data` | Export reports and data to CSV/PDF |
| Admin | `manage_staff` | Create, edit, delete staff accounts |
| Admin | `delete_records` | Delete sensitive records (with audit trail) |
| Admin | `manage_settings` | Modify store settings |
| Admin | `view_audit_logs` | View audit logs (typically owner-only) |

### Staff Management
*   **Add Staff** — Owner creates staff with name, email, custom permissions, and auto-generated Employee ID (e.g., `STAFF-4293`).
*   **Max Staff Limit** — Enforced by subscription plan (`maxStaff` field). Exceeding the limit prompts an upgrade.
*   **Update Staff** — Modify permissions, name, email, or active status.
*   **Soft Delete** — Staff are deactivated (`isActive: false`), not hard-deleted.
*   **Password Reset** — Owners can reset any staff member's password.
*   **Audit Trail** — All staff CRUD actions are logged to the Audit Log.

---

## 🛒 3. Module: The Intelligent POS (Transactional Master)
The Point of Sale is the heart of the pharmacy. ShifaHub's POS is a "Zero-Lag" environment engineered for speed and accuracy.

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
*   **Payment Methods:** Cash, credit (Khata), or mixed payment.
*   **Digital Invoice:** Auto-generated invoice with QR code, receipt footer, and store branding.
*   **Receipt Settings:** Configurable paper size (thermal/A4/A5), header/footer messages, logo, QR code toggle.

### Return & Refund Protocol (RRP)
*   **Integrated Verification:** Returns require a valid Invoice Number or a Barcode scan of the receipt.
*   **Inventory Reconciliation:** Returned items are added back to their *original batch* to ensure expiry accuracy.
*   **Financial Reversal:** If the sale was on credit, the customer's balance is automatically reduced.

---

## 📦 4. Module: Inventory & Supply Chain Control
ShifaHub turns "Dead Stock" into "Liquid Cash" through proactive monitoring and smart replenishment.

### Global Catalog & Easy-Import
*   **Master Database:** 15,000+ verified pharmaceutical items across multiple global companies.
*   **Company Catalog:** Manage pharmaceutical companies (GSK, Getz, Sanofi, etc.) with company-wise medicine listings.
*   **Strategy:** Move away from manual data entry. Use the "One-Click Import" to seed your inventory from the master database updates.

### Batch Tracking System
*   Each medicine maintains an array of `batches`, each with:
    *   `batchNumber` — Unique identifier
    *   `expiry` — Expiration date
    *   `purchasePrice` — Cost price (for COGS calculation)
    *   `salePrice` — Selling price
    *   `quantity` — Current stock in this batch
*   **Soft Delete:** Medicines are marked `deleted: true`, never hard-deleted, preserving historical sales data.

### Expiry Sentinel & Proactive Clearance
*   **3-Tier Alert System:**
    1.  **Safe Zone (Green):** > 6 months to expiry.
    2.  **Warning Zone (Yellow):** 3-6 months. Triggers a dashboard alert.
    3.  **Critical Zone (Red):** < 3 months. Highlights items in the POS.
*   **Configurable Alert Threshold:** Each store sets its own `expiryAlertDays` (default: 30 days, range: 1–90).
*   **Smart Strategy (Clearance Automation):** The system empowers owners to automatically apply "Clearance Discounts" to items in the Critical Zone, turning potential trash into revenue without manual intervention.
*   **Hard Block:** System prevents the sale of items that have passed their `expiryDate`.

### Stock Procurement & Intelligent Replenishment
*   **Low Stock Dashboard:** Visual "Heat Map" of items nearing `minStock`.
*   **Configurable Low Stock Threshold:** Each store sets its own `lowStockThreshold` (default: 10 units).
*   **Intelligent PO Builder:** Move beyond static lists. The system calculates needs based on **Sales Velocity** (when to buy) vs just Stock Levels (what to buy), enabling Just-In-Time inventory management.

---

## 💰 5. Module: The Unified Ledger (Khata 2.0)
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

### Expense Tracking
*   **CRUD Operations:** Add, view, and manage daily business expenses.
*   **Categories:** Rent, Electricity, Salaries, Others (customizable per store via `financialSettings.expenseCategories`).
*   **Date Filtering:** Filter expenses by date range for reporting.

---

## 💳 6. Module: Subscription & Billing Engine

### Subscription Lifecycle
```
[Self-Register] → [OTP Verify] → [Start Trial (30 days)] → [Trial Reminder (7d, 3d)]
    → [Trial Expired → BLOCKED]
    → [Choose Plan → Manual Payment] → [Admin Approves → ACTIVE]
        → [Expiry Warning (7d)] → [EXPIRED → GRACE PERIOD (7 days)]
            → [Grace Period End → BLOCKED]
            → [Renew → ACTIVE]
```

### Subscription States
| State | Effect | Duration |
| :--- | :--- | :--- |
| `trial` | Full access, limited features | 30 days |
| `active` | Full plan access | Based on plan duration |
| `grace_period` | Full access + warning banners | 7 days (configurable) |
| `expired` | Read-only access | Until renewal |
| `blocked` | No access (locked out) | Until admin action |

### Plan Configuration
*   **Plan Fields:** `name`, `duration`, `durationType` (monthly/3-months/6-months/yearly), `price`, `features` (UI display), `featureKeys` (logic), `maxStaff`, `maxMedicines`, `isActive`.
*   **Feature Gating:** The `subscriptionGuard` middleware checks if a store's active plan includes a specific `featureKey` before allowing access to protected routes.
*   **Custom Features:** Super Admin can enable additional features per-store via `enabledFeatures` array (bypass plan limitations).

### Payment Verification (Manual Path)
1.  **Store Owner** selects a plan → submits payment screenshot (EasyPaisa/JazzCash/Bank Transfer).
2.  Payment is logged with `status: 'pending'` and reference details.
3.  **Super Admin** receives notification → reviews the screenshot → clicks **"Approve"** or **"Reject"**.
4.  On approval: Subscription is activated, `subscriptionExpiryDate` is set, feature flags are updated instantly.
5.  **Audit Trail:** All payment approvals/rejections are logged.

### Grace Period Display
*   When a store enters `grace_period`, the dashboard shows a prominent alert with the exact number of remaining days.
*   **Bilingual:** Messages are shown in English or Urdu based on the store's language preference.
*   **Cron Job:** The `subscriptionCheck` cron (runs daily at midnight) automatically transitions stores from `active` → `grace_period` → `blocked`.

---

## 📊 7. Module: Reports & Business Intelligence (5 Report Engines)

### 7.1 Sales Analytics
*   **Daily Sales Report:** Revenue, order count, average order value, hourly breakdown.
*   **Advanced Sales Report:** Company-wise and medicine-wise breakdowns.
*   **Top Selling Products:** Ranked by revenue and quantity sold.
*   **Trend Analysis:** Day-over-day and month-over-month comparisons.

### 7.2 Financial Health
*   **Net Profit Calculation:** `(Sales - Tax - Discounts) - (COGS) - (Store Expenses)`.
*   **Customer Risk Report:** Identifies customers with high outstanding balances and overdue payments.
*   **Supplier Aging Report:** Shows payable aging buckets (0–30, 31–60, 61–90, 90+ days).
*   **Financial Health Metrics:** Liquidity ratios, receivables turnover, payable aging.
*   **Capital Audit PDF:** One-click downloadable PDF with full financial health snapshot using pdfkit.

### 7.3 Inventory Intelligence
*   **Inventory Report:** Full stock valuation, batch-wise breakdown.
*   **Expiry Loss Report:** Projected loss from expiring stock within configurable time windows.
*   **Stock Turnover Ratio:** Identifying which medicines are "sitting on the shelf" for too long vs your overhead costs.

### 7.4 Operational Intelligence
*   **Profit/Loss Report:** Multi-period P&L with COGS, gross profit, net profit.
*   **Expense Analysis:** Category-wise expense breakdown with trends.

### 7.5 Staff Performance Reports
*   **Staff Efficiency Ledger:** See which employee has the highest sales-per-hour and the fewest returns.
*   **Individual Performance:** Per-employee revenue, transaction count, and return rate.
*   *Smart Strategy: Gamify this data to incentivize staff performance.*

---

## 🔔 8. Module: Notification & Communication System

### In-App Notifications
*   **Types:** `expiry`, `low-stock`, `daily-report`, `monthly-report`, `subscription-expiring`, `grace-period-started`, `trial-reminder`, `subscription-blocked`, `system`, `info`, `payment_received`.
*   **Severity Levels:** `info`, `warning`, `critical`.
*   **Auto-Read:**  Notifications can be marked as read individually or bulk-marked.
*   **Action URLs:** Each notification can deep-link to the relevant page (e.g., `/inventory?filter=expiring`).

### Email Notifications
*   **Pro HTML Templates:** Branded, responsive email templates with bilingual content (English + Urdu).
*   **Template Types:** Daily report, monthly report, subscription alerts, grace period, trial reminders, system alerts, OTP verification, password reset.
*   **Smart CC Logic:** Super Admins are automatically CC'd on critical notification types (payments, system alerts, subscription events) but NOT on individual store daily/monthly reports (they receive their own global reports).
*   **Store-Level Opt-out:** Each store can toggle `emailAlerts`, `expiryAlerts`, `lowStockAlerts`, `whatsappAlerts` in their notification settings.
*   **Force Email:** Critical notifications (subscription blocked, daily summary, grace period) bypass the opt-out settings.

### Global Announcements (Broadcasts)
*   **Persistent Banners:** Non-dismissible bar at the top for maintenance, payment reminders, or urgent news.
*   **Rich-Text Broadcasts:** News and tutorials displayed on all store dashboards.
*   **Target Audience:** Can target `all`, `active_stores`, or `expired_stores`.
*   **Auto-Dismiss:** Dashboard broadcasts auto-dismiss after 15 seconds.

---

## ⏰ 9. Module: Automated Cron Jobs (4 Background Workers)

| Cron Job | Schedule | Purpose |
| :--- | :--- | :--- |
| **Daily Alerts** | `0 8 * * *` (8 AM daily) | Scans all active stores for expiring medicines and low-stock items. Creates notifications for store owners. |
| **Subscription Check** | `0 0 * * *` (Midnight daily) | Checks for expiring subscriptions (7-day warning), transitions to grace period, handles trial expiry (with 7-day and 3-day reminders), blocks stores post-grace. |
| **Analytics Alerts** | `0 9 * * *` (9 AM daily) + `0 10 1 * *` (Monthly) | Sends daily business reports to all store owners (even zero-sales). Sends global network report to super admins. Monthly reports on the 1st. |
| **Scheduled Backups** | `0 3 * * *` (3 AM daily) | Runs compressed, hashed backups for all stores based on their individual backup frequency settings (daily/3-day/weekly). |

*   All cron jobs run an **initial trigger** on server startup (with staggered delays to avoid database overload).
*   All cron jobs check `mongoose.connection.readyState` before executing.

---

## 💾 10. Module: Backup & Data Protection

### Backup Architecture
*   **Per-Store Backups:** Each store gets its own backup containing: medicines, sales, customers, suppliers, customer ledger, supplier ledger, expenses, purchases, returns, notifications, and store settings.
*   **Compression:** All backups are compressed using `zlib` (gzip) to minimize storage.
*   **Integrity Hash:** Each backup is SHA-256 hashed to detect corruption.
*   **Trigger Types:** `MANUAL` (owner-initiated from Settings) or `SCHEDULED` (cron job).
*   **Backup Labels:** Optional user-friendly labels (e.g., "Before Month-End Audit").

### Backup Settings (Per Store)
| Setting | Options | Default |
| :--- | :--- | :--- |
| `frequency` | daily, 3-day, weekly | weekly |
| `lastBackupDate` | Date | — |
| `lastBackupStatus` | success, failed | success |
| `notifyOnSuccess` | Boolean | false |
| `notifyOnFailure` | Boolean | true |

### Dashboard Health Indicator
*   The dashboard shows a **Backup Health** widget that displays:
    *   **Protected** (green) — Last backup < 10 days ago.
    *   **Outdated** (amber) — Last backup > 10 days ago.
    *   **Risk Detected** (red) — Last backup failed.
*   A persistent **amber banner** appears when backups are highly outdated, linking to backup settings.

### Super Admin Global Backup
*   Super Admin can trigger a **Global Backup** for all stores simultaneously from the System Maintenance panel.

---

## 🛡️ 11. Module: Super Admin Command Center (The Hub)

### Dashboard Overview
*   **System Stats:** Total stores, users, revenue, active subscriptions, pending payments, active trials.
*   **Recent Activity:** Latest store registrations and user creations.
*   **System Health:** CPU, memory, uptime, database connection status.

### Store Management
*   **Create Store** — Full form with owner email, auto-generates an owner account, sends credentials via email.
*   **Edit Store** — Modify any store settings, subscription, features.
*   **Block/Unblock** — Toggle store access with reason. Blocked stores get a `403` on all API calls.
*   **Approve/Reject** — New store registrations can require admin approval (`approvalStatus: pending → approved/rejected`).
*   **Delete Store** — Soft delete (deactivates owner + store) with full audit logging.

### User Management
*   **Create User** — Create any role (superAdmin, support, finance, admin).
*   **List All Users** — Searchable, filterable user directory.
*   **Edit/Deactivate User** — Modify roles, permissions, or deactivate accounts.

### Admin Team
*   **Manage Support Staff** — Create and manage support, finance, and admin team members.

### Communication Center
*   **Global Announcements** — CRUD for platform-wide broadcasts with targeted audiences.
*   **Contact Messages** — View and respond to contact form submissions from the public website.

### Feature Flag Manager
*   **Per-Store Feature Override** — Enable/disable specific features for individual stores without changing their plan.

### Custom Feature Requests
*   **Request Pipeline:** Stores submit feature requests → Super Admin reviews → Approves/Rejects/Sets priority.
*   **Status Tracking:** Pending → In Review → Approved/Rejected.

### Marketplace Add-on Manager
*   **CRUD Add-ons:** Create and manage optional purchasable add-ons (Scanner Support, Cloud Backups, Custom Dev, Hosting).
*   **Per-Store Activation:** Enable/disable add-ons for individual stores via `optionalExtras`.

### System Maintenance
*   **Maintenance Mode:** A "Global Switch" to lock all stores simultaneously for server updates. Super Admins bypass via permanent token.
*   **System Check:** Triggers a health check reporting CPU, memory, uptime, and database status.
*   **Global Backup Trigger:** One-click backup for all stores.

### Security & Auditing
*   **Global Audit Logs:** View all audit actions across all stores, filterable by store, user, action type, and date range.
*   **Admin Profile:** Update admin name, email, and password.

### Plan Management
*   **CRUD Subscription Plans:** Create, update, and delete subscription plans with pricing, features, staff limits, and medicine limits.

### Analytics Dashboard
*   **Platform-Wide Analytics:** Revenue trends, store performance, subscription health, and network-level insights.

---

## 📋 12. Module: Store Settings (12 Configuration Groups)

### Core Settings
| Setting Group | Key Fields |
| :--- | :--- |
| **General** | name, address, phone, licenseNumber, language (en/ur), currency (PKR), layout (sidebar/navbar) |
| **Receipt** | footerMessage, showFooterMessage, showLogo, showQrCode, enableCameraScanner, enableHandheldScanner, paperSize (thermal/a4/a5), headerMessage |
| **Inventory** | lowStockThreshold, expiryAlertDays, autoOutOfStock, batchTracking |
| **Financial** | profitCalculationMethod (FIFO/Average), creditSaleLimit, taxPercentage, expenseCategories[] |
| **Notifications** | expiryAlerts, lowStockAlerts, emailAlerts, whatsappAlerts, dailySummary |
| **Advanced** | scannerMode (standard/pro), aiMode (disabled/predictive/financial) |
| **Branding** | primary color, secondary color |
| **Backup** | frequency, lastBackupDate, lastBackupStatus, notifyOnSuccess, notifyOnFailure |

### Optional Extras (Paid Add-ons)
| Extra | Description |
| :--- | :--- |
| `hasScannerSupport` | Paid hardware integration |
| `hasCustomDev` | Custom invoice/features |
| `hasManagedBackups` | Automated cloud backups |
| `hasHosting` | Domain/SSL management |

### Logo Upload
*   Owners can upload a store logo via the Settings page. Stored in `/uploads/` and served statically.

---

## ❓ 13. Module: Help Center & Onboarding

### Help Center
*   **Knowledge Base:** Searchable `HelpArticle` collection with categorized articles.
*   **FAQs:** Frequently asked questions with answers.
*   **Contact Support:** Users can submit support messages via a contact form (stored in `ContactMessage`).

### Onboarding Tour
*   **First-Time Setup:** When a new owner logs into the dashboard for the first time (`hasCompletedOnboarding: false`), an interactive **OnboardingTour** component guides them through the key features.
*   **Contextual Help:** Throughout the dashboard, contextual help tooltips link to relevant help articles.

---

## 📋 14. Operational Workflows (The "How-To" Bible)

### Workflow A: Self-Registration & Onboarding
1.  **Owner** visits the registration page → fills out name, email, password.
2.  **OTP** is sent to email → user verifies the code.
3.  Account is created with `role: 'owner'`, redirected to **Start Trial** page.
4.  **Start Trial:** Owner fills store details (name, address, phone) → System auto-creates:
    *   A `Store` document with default settings.
    *   A trial `Subscription` (30 days, no plan required).
    *   Sets `subscriptionStatus: 'trial'` and `subscriptionExpiryDate`.
5.  **Onboarding Tour** appears on first dashboard visit.
6.  **Inventory Seed:** Owner imports the "Top 50" fast-moving items from the Global Catalog.
7.  **Hardware Sync:** Owner plugs in a USB Barcode Scanner (Plug-and-Play).

### Workflow B: Super Admin Creates a Store
1.  **Registry:** Super Admin fills the Create Store form → System auto-creates owner account with temporary password.
2.  **Credentials Emailed:** Owner receives login credentials via branded email.
3.  **Staffing:** Owner adds staff with restricted permissions from the Staff page.

### Workflow C: The "Golden Sale"
1.  **Staff** checks the "Search Box" (Salt-Aware).
2.  **System** shows "Batch A expiring in 2 months" and "Batch B expiring in 2 years" (FIFO).
3.  **Staff** selects Batch A.
4.  **Checkout:** Staff uses Hotkeys to finalize the sale. System creates a digital invoice with QR code.

### Workflow D: Subscription Renewal
1.  **Owner** receives email/notification "Subscription expiring in 7 days".
2.  **Owner** navigates to Subscription page → selects a plan.
3.  **Owner** pays via EasyPaisa/JazzCash/Bank → uploads screenshot.
4.  **Super Admin** receives notification → verifies payment → clicks "Approve".
5.  **System** activates the plan instantly, updates feature flags, sends confirmation email.

### Workflow E: Grace Period Flow
1.  **Subscription expires** → Cron job transitions store to `grace_period` (7 days).
2.  **Dashboard** shows prominent amber banner: "Grace Period Active — X days remaining".
3.  **Email** sent to owner with grace period details (bilingual).
4.  **If renewed** → Status returns to `active`.
5.  **If not renewed** → After grace period, store becomes `blocked`. Dashboard locked.

---

## ⚖️ 15. Module: Legal & Compliance

### Dynamic Legal Pages
*   **Terms of Service** — Stored in `Policy` model (`type: 'terms'`).
*   **Privacy Policy** — Stored in `Policy` model (`type: 'privacy'`).
*   **SLA** — Service Level Agreement (`type: 'sla'`).
*   **Refund Policy** — (`type: 'refund'`).
*   **Super Admin** can update all legal documents from the admin panel. Changes are instantly reflected on the public-facing legal pages.

---

## 🔒 16. Technical Resilience & Security

### Authentication Security
*   **Password Hashing:** bcryptjs with 10 salt rounds (pre-save hook on User model).
*   **JWT Tokens:** 7-day expiry, signed with `JWT_SECRET`.
*   **OTP Verification:** 6-digit OTP with expiry stored on the PendingUser document.
*   **Brute-Force Protection:** Auth routes limited to 15 requests per 10 minutes.

### Data Security
*   **NoSQL Injection Prevention:** Custom `mongoSanitizeCustom` middleware strips `$` and `.` from request bodies.
*   **XSS Prevention:** Custom `xssCleanCustom` middleware sanitizes all string inputs.
*   **HTTP Parameter Pollution:** `hpp` middleware prevents duplicate parameter attacks.
*   **Helmet:** Full HTTP security headers including CSP, X-Frame-Options, HSTS.

### Audit Log (Immutable)
*   **"Honest Record-Keeping":** Every sensitive action is logged: staff creation/deletion, price changes, invoice deletions, payment approvals, store blocks.
*   **Cannot be deleted** by the store owner — only viewed.
*   **Fields:** `storeId`, `staffId`, `action`, `details`, `metadata`, `ipAddress`, `userAgent`.

### API Route Security
*   All routes protected by `auth` middleware (JWT verification).
*   Store routes additionally protected by `tenant` middleware (storeId extraction).
*   Sensitive routes require specific role checks (`roleCheck('superAdmin')`).
*   Feature-gated routes use `subscriptionGuard('feature_key')`.

### Health Check Endpoint
*   `GET /health` — Returns server status, uptime, and database connection state.

### Graceful Shutdown
*   `SIGTERM` handler ensures in-flight requests complete before the process exits.

---

## 🌐 17. API Route Map (24 Route Files)

| Route Prefix | Auth | Description |
| :--- | :--- | :--- |
| `/api/auth` | Public/Auth | Register, verify OTP, login, profile, password reset |
| `/api/super-admin` | SuperAdmin | Store CRUD, user CRUD, settings, catalog, announcements, policies, audit, backups |
| `/api/store` | Owner/Staff | Dashboard stats, settings, daily summary, custom requests, marketplace |
| `/api/medicine` | Owner/Staff | Medicine CRUD, batch management, expiring check, global import |
| `/api/sale` | Owner/Staff | Create sale, list sales, void sale |
| `/api/return` | Owner/Staff | Process returns, list returns |
| `/api/customer` | Owner/Staff | Customer CRUD, credit management |
| `/api/supplier` | Owner/Staff | Supplier CRUD, payable management |
| `/api/ledger` | Owner/Staff | Customer ledger, supplier ledger entries |
| `/api/expenses` | Owner/Staff | Expense CRUD |
| `/api/staff` | Owner | Staff CRUD, password reset |
| `/api/report` | Owner/Staff | Inventory, daily sales, P&L, expiry loss, top products, advanced sales |
| `/api/financial-report` | Owner | Customer risk, supplier aging, health metrics, capital audit PDF |
| `/api/inventory-report` | Owner/Staff | Inventory intelligence reports |
| `/api/staff-report` | Owner | Staff performance reports |
| `/api/analytics` | Owner/Staff | Analytics dashboard data |
| `/api/subscription` | Owner/Admin | Plans, subscriptions, trials, manual payments |
| `/api/payment` | Owner/Admin | Payment records and history |
| `/api/notifications` | Owner/Staff | Notification CRUD, mark as read |
| `/api/help` | Public/Auth | Help articles, FAQs, contact messages |
| `/api/backups` | Owner | Manual backup trigger, backup history |
| `/api/audit` | Owner | View store audit logs |
| `/api/legal` | Public | Fetch legal documents (terms, privacy, SLA, refund) |
| `/api/store` (logo) | Owner | Logo upload via Multer |

---

## 🚀 18. Future Roadmap & Smart Recommendations
*Strategic Roadmap for reducing workload and increasing value.*

### Enhanced Supplier Integration
*   **Current:** Tracks "Payable Aging".
*   **Future:** Direct digital communication. Automatically transmit POs to preferred distributors to close the supply chain loop (B2B Marketplace).

### Patient-Centric Evolution
*   **Current:** Focus on Store Operations.
*   **Future:** Medication Reminders for chronic patients (e.g., "Refill Due" SMS for BP/Diabetes meds), adding end-user value.

### WhatsApp Integration
*   **Current:** Placeholder in notification settings (`whatsappAlerts: true`).
*   **Future:** Integrate WhatsApp Business API for instant alerts, digital receipts, and customer communication.

### AI-Powered Features
*   **Current:** `aiMode` field exists in advanced settings (disabled/predictive/financial).
*   **Future:** Predictive stock ordering, demand forecasting, and automated financial insights.

### Online Payment Gateway
*   **Current:** Manual payment verification via screenshot.
*   **Future:** Integrate JazzCash/EasyPaisa API for instant automated payment processing (service stubs already exist).

### Honest Review of Current Capabilities
| Feature | Review | Recommendation for Improvement |
| :--- | :--- | :--- |
| **Sales** | High performance with POS and barcode scanning. | Integrate SMS API add-ons for instant digital receipts. |
| **Returns** | Strong reconciliation logic with batch-level accuracy. | Use Audit Logs to review *why* returns happen (damaged vs wrong item). |
| **Customer Khata** | Excellent Statement Generation with PDF export. | Use Communication Center to broadcast payment reminders. |
| **Supplier Khata** | Effective Payable Aging with aging buckets. | Automate POs based on 30-day sales velocity to keep stock lean. |
| **Subscriptions** | Full lifecycle with trial, grace, and blocking. | Add auto-renewal with payment gateway integration. |
| **Backups** | Compressed, hashed, per-store with scheduling. | Add cloud upload (AWS S3) for off-site disaster recovery. |
| **Reports** | 5 report engines with PDF export. | Add chart visualizations and comparative period analysis. |
| **Notifications** | Multi-channel (in-app + email) with bilingual support. | Add WhatsApp and push notification channels. |

---

*© 2026 ShifaHub Technologies. All rights reserved.*
