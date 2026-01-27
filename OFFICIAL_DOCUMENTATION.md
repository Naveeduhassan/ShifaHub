# ShifaHub SaaS - Official Documentation
**Version:** 1.0.0  
**Last Updated:** January 26, 2026  
**Platform:** Pharmacy Management System (Multi-Tenant SaaS)

---

## � Table of Contents
1.  [Executive Summary](#-executive-summary)
2.  [System Architecture](#️-system-architecture)
3.  [User Roles & Permissions](#️-user-roles--permissions)
4.  [Features Reference](#-features-reference)
5.  [Operational Workflows](#-operational-workflows)
6.  [Maintenance & Support](#-maintenance--support)
7.  [Security Protocols](#-security-protocols)
8.  [Legal & Business Framework](#-legal--business-framework)

---


## �📖 Executive Summary
ShifaHub is a specialized, multi-tenant SaaS platform designed for pharmacies in Pakistan. It provides a complete digital ecosystem for managing inventory, sales (POS), staff, and accounts, tailored to local market needs with Roman Urdu support and offline-first capabilities.

---

## 🏗️ System Architecture

### Tech Stack
-   **Frontend:** React.js (Vite), Tailwind CSS, Framer Motion, TanStack Query.
-   **Backend:** Node.js, Express.js.
-   **Database:** MongoDB (Scalable Schema).
-   **Authentication:** JWT (JSON Web Tokens) with Role-Based Access Control (RBAC).

### Key Modules
1.  **Core SaaS Engine:** Subscription management, tenant isolation, automated billing.
2.  **Inventory System:** Batch tracking, expiry alerts, low stock monitoring.
3.  **Financial Ledger (Khata):** Double-entry recording for suppliers and customers.
4.  **Admin Governance:** Global feature flags, broadcast system, legal CMS.

---

## 🛡️ User Roles & Permissions

| Role | Access Level | Description |
| :--- | :--- | :--- |
| **Super Admin** | ⚡ Full System | Manages all stores, subscriptions, plans, and global settings. |
| **Store Owner** | 🗝️ Store Level | Full control over their specific pharmacy (Staff, Inventory, Settings). |
| **Staff/Cashier** | 🛒 Restricted | Access to POS and Sales only. No access to sensitive profit reports or settings. |

---

## 🚀 Features Reference

### 1. Subscription & Billing (SaaS Core)
*   **Plans:** Basic, Pro, Enterprise tiers with configurable limits.
*   **Automated Expiry:** System auto-locks features when a subscription expires.
*   **Grace Period:** Configurable buffer time for late payments.
*   **Payment Gateways:** Manual verification workflow for EasyPaisa/JazzCash.

### 2. Smart Inventory
*   **Medicine Catalog:** Global database allowing 1-click import of medicines.
*   **Expiry Alerts:** Automated notifications 30/60 days before medicine expiry.
*   **Batch Tracking:** Trace sales back to specific supplier batches.

### 3. Point of Sale (POS)
*   **Fast Billing:** Keyboard-first interface for rapid checkout.
*   **Thermal Printing:** Optimized receipt layouts (58mm/80mm).
*   **Offline Support:** Basic operations continue during network interruptions.

### 4. Layout Engine (Pro Feature)
*   **Dual Mode:** Store owners can toggle between **Sidebar** (Classic) and **Navbar** (Modern) layouts.
*   **Persistent Preference:** UI choice is saved to the user profile.

---

## 📋 Operational Workflows

### A. Onboarding a New Pharmacy
1.  Super Admin creates a store account from the Admin Panel.
2.  Assigns an initial "Trial" or "Active" plan.
3.  Store Owner logs in, sets up their profile (Logo, Address).
4.  Owner imports medicines from the Global Catalog or adds them manually.

### B. Subscription Renewal
1.  Store Owner requests renewal via "My Subscription" page.
2.  Uploads payment screenshot (EasyPaisa/JazzCash).
3.  Super Admin receives notification and verifies payment.
4.  Super Admin approves request -> Store License extended instantly.

---

## 🔧 Maintenance & Support

### System Health
*   **Audit Logs:** All critical actions (deletions, setting changes) are logged for security.
*   **Maintenance Mode:** Super Admin can lock the platform for updates.

### Help & Support
*   **In-App Help Center:** Built-in guidance system with role-based access:
    *   **Store Owners/Staff:** Access to "Store Owner Guide" only.
    *   **Super Admin:** Full access to both "Super Admin Guide" and "Store Owner Guide".
    *   **Content:** Features Roman Urdu examples to simplify technical terms (e.g., *Inventory* = *Maal ka record*).
*   **Support Inbox:** Direct channel for verified store owners to contact administration.

---

## 🔒 Security Protocols
1.  **Data Isolation:** Strict checks ensure one store cannot access another's data.
2.  **Session Management:** Auto-logout on token expiry.
3.  **Input Validation:** All API inputs prioritized to prevent injection attacks.
4.  **Role Enforcement:** Middleware verified on every protected route.

---
---

## ⚖️ Legal & Business Framework

### 1. Essential Legal Agreements
Every store owner must agree to these terms before signup:
*   **Terms & Conditions (T&C):** Rules of usage, avoiding prohibited items.
*   **Privacy Policy:** Commitment to data security (Encrypted storage, no selling of patient data).
*   **Refund Policy:**
    *   *System Glitch:* 100% Refund.
    *   *Change of Mind:* No Refund after 3 days.
*   **SLA (Service Level Agreement):**
    *   **Uptime Guarantee:** 99.5%
    *   **Support Response:** 24h for Critical, 48h for General queries.

### 2. Pricing & Plan Limits
*Clear boundaries to prevent disputes ("Jahan hadd clear ho, wahan dispute nahi hota").*

| Plan | Price (PKR / Month) | Stores | Users | Medicine Limit | Reports | Backups | Support | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Basic** | **12,000** | 1 | 2 (Owner + 1 Staff) | 1,000 Items | Daily Sales | Weekly | Email Only | Ideal for small pharmacy |
| **Pro** | **16,000** | 1 | 5 | 10,000 Items | Weekly + Profit/Loss | Daily | Priority Chat | Best for growing pharmacy |
| **Enterprise** | **20,000** | Unlimited | Unlimited | Unlimited | Full Analytics | Hourly | Unit Mgr | Large chains |

#### 🔥 Optional Extras (One-Time or Monthly Add-ons)
| Feature | Price (PKR) | Notes |
| :--- | :--- | :--- |
| **Barcode Scanner Support** | 15,000 – 25,000 | Hardware integration for fast POS |
| **Custom Feature Dev** | 10,000+ | Only applied to requesting store |
| **Hosting + Domain** | 10,000 – 15,000 | Initial setup & SSL |
| **Data Backup Setup** | 8,000 – 12,000 | Automated & secure |

### 3. Payment Terms
*   **Methods:** JazzCash / Easypaisa (Manual Verification).
*   **Billing Cycle:** Monthly (Manual renewals, Future: Auto-renew).
*   **Grace Period:** 7–10 Days configurable for late payments.

### 4. Feature Request Policy
*Strategy to manage custom demands ("Custom cheez sab ko nahi milti").*

*   **A) Global Feature:** If a requested feature benefits *all* stores, it is developed for free and pushed to the main branch.
*   **B) Custom Feature:** If a feature is specific to one store (e.g., custom invoice layout):
    *   Paid Development (One-time fee).
    *   Controlled via **Feature Flag** (only enabled for that specific Tenant ID).

### 5. Support & Maintenance Model
*   **Standard Maintenance (Active Subscription):**
    *   ✅ Bug Fixes: **FREE**
    *   ✅ Minor UI Improvements: **FREE**
    *   ❌ Major New Modules: **PAID** (or Plan Upgrade)
*   **Declined Maintenance:**
    *   If a store refuses updates, any future bug fix or compatibility adjustment is **BILLABLE**.

### 6. Data Ownership & Exit Policy
*   **Ownership:**
    *   **Data:** Belongs 100% to the Store Owner (Patient records, Sales history).
    *   **Software:** Belongs 100% to ShifaHub SaaS.
*   **Exit Strategy:**
    *   If a store cancels, they have **30 days** to export their data (CSV/PDF).
    *   After 90 days of inactivity/non-payment, data is **permanently deleted** for security.

---

*Property of ShifaHub Technologies.*
