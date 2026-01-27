# 🏥 ShifaHub - The Complete Architecture for Healthcare SaaS

[![Tech Stack](https://img.shields.io/badge/Stack-MERN-blue.svg)](https://github.com/Naveeduhassan/ShifaHub)
[![Lifecycle](https://img.shields.io/badge/Status-Pro--Grade-success.svg)](https://shifahub.pk)
[![SaaS](https://img.shields.io/badge/Model-Multi--Tenant-orange.svg)](https://app.shifahub.pk)

**ShifaHub** is a high-performance, multi-tenant SaaS ecosystem engineered specifically for the pharmaceutical and healthcare industry. It provides a robust, enterprise-grade suite of tools to manage inventory, sales, financials, and staff across multiple pharmacy locations with unified oversight.

---

---

## 📚 Official Documentation
For complete technical manual, business rules, and operational workflows, please refer to the **[Official SaaS Documentation](./OFFICIAL_DOCUMENTATION.md)**.
It covers:
- User Roles & Permissions Matrix
- Comprehensive API Features
- Legal & Business Framework (SLA, T&C)
- Operational Workflows (Onboarding, Billing)

---

## 🚀 Enterprise-Grade Capabilities

ShifaHub goes beyond basic POS functionality, offering a deep architecture for business continuity and growth.

### 🛡️ Disaster Recovery & Data Integrity
- **Automated Gzip Backups**: System-wide weekly backups performed every Sunday at 3:00 AM using `Node-Cron`.
- **SHA-256 Integrity Checks**: Every backup includes a cryptographic hash to ensure data zero-tamper during restoration.
- **Store-Isolated Restoration**: A "Danger Zone" feature allowing store owners to perform full system restores from compressed archives.
- **Atomic Cleanup**: Restoration process clears 11+ MongoDB collections (Medicines, Sales, Ledgers, etc.) before re-injection to prevent data collisions.

### 💳 Subscription & Lifecycle Management
- **Intelligent Onboarding**: Automated 30-day "Free Trial" generation upon store creation.
- **Multi-Tier Plan Engine**: Flexible pricing modules (Monthly, 3-Months, 6-Months, Yearly) managed via Super Admin.
- **Manual Payment Gateways**: Integration for **JazzCash** and **EasyPaisa** with proof-of-payment (Screenshot) upload.
- **Verification Workflow**: Super Admin verification queue to approve/reject manual payments and activate memberships.
- **Grace Period Support**: Automated subscription check logic to manage expired accounts and restricted access.

### 🛠️ Advanced Settings & Customization
- **Total Branding Control**: Upload store logos, update addresses, and manage contact info with real-time UI previews.
- **Thermal Receipt Optimization**: 
    - Toggle Logo/QR Code visibility on invoices.
    - Customizable Footer Message (Policies, Thank You notes).
    - Auto-generated QR codes on every invoice for digital verification.
- **Hardware Agnostic Scanning**: 
    - **Pro Mode**: Hardware optimization for handheld QR/Barcode scanners.
    - **Lens Mode**: Toggleable Web-Cam based scanning for mobile-first environments.
- **Localization (i18n)**: Native supporting for **English** and **Urdu**, including full RTL (Right-to-Left) UI support for the Pakistani market.

### 📈 Super Admin Platform Analytics
- **Marketplace Overview**: Real-time tracking of total stores, active memberships, and blocked entities.
- **Revenue Intelligence**: Deep-dive analytics into revenue-by-plan and monthly growth trends.
- **Top Store Leaderboard**: Automated ranking of stores by sales volume and transaction frequency.
- **Store Growth Engine**: 12-month visual growth trends for platform expansion tracking.

### 🔐 Audit & Compliance
- **Immutable Audit Logs**: Every critical action (Backups, Deletions, Profile Changes) is captured in a system-wide audit trail.
- **Staff Accountability**: Detailed logs attribute actions to specific staff members with timestamps and metadata.
- **Role-Based Security**: Granular access control (Owner vs. Staff) for sensitive modules like Backups and Settings.

---

## 🛠 Pro Tech Stack

### Frontend Architecture
- **Framework**: React 19 + Vite (Next-gen bundling).
- **Styling**: Tailwind CSS 4 + Framer Motion (Glassmorphism & Micro-animations).
- **Data Layer**: TanStack Query v5 + Zustand (Optimistic UI & Hydration).
- **Visualization**: Recharts (Interactive SVG charting).
- **Tooling**: Lucide React (Iconography), React-Hot-Toast (UX Feedback).

### Backend Engineering
- **Runtime**: Node.js & Express.js (High throughput).
- **Database**: MongoDB & Mongoose (Schema-based ODM).
- **Security**: JWT, BcryptJS, Helmet, Express-Rate-Limit (Brute-force protection).
- **Automated Tasks**: Node-Cron for scheduled reports, backups, and subscription checks.
- **Communication**: Nodemailer with custom HTML templates for system alerts.
- **Reporting**: PDFKit & JSPDF for server-side and client-side invoice generation.

---

## 🏗 Modular Structure

```text
ShifaHub/
├── shifahub-backend/
│   ├── controllers/      # Business logic (Sale, Subscription, Backup)
│   ├── cron/             # Scheduled system tasks
│   ├── middleware/       # Auth, Tenant isolation, Multi-role
│   └── routes/           # RESTful API Endpoints
└── shifahub-frontend/
    ├── src/
    │   ├── components/   # Atomic & Layout components
    │   ├── pages/        # Route-based views
    │   ├── store/        # Zustand state management
    │   └── utils/        # API Axios wrapper & i18n
```

---

## ⚙️ Development Setup

1. **Clone & Install**:
   ```bash
   git clone https://github.com/Naveeduhassan/ShifaHub.git
   cd ShifaHub
   ```

2. **Environment Configuration**:
   Create `.env` in `shifahub-backend/`:
   ```env
   MONGODB_URI=mongodb://...
   JWT_SECRET=your_secret_key
   GOOGLE_API_KEY=gemini_key
   EMAIL_USER=smtp_user
   EMAIL_PASS=smtp_pass
   ```

3. **Launch Services**:
   ```bash
   # Terminal 1: Backend
   cd shifahub-backend && npm run dev
   
   # Terminal 2: Frontend
   cd shifahub-frontend && npm run dev
   ```

---

## 🌍 Localization
Fully translated and optimized for localized markets:
- 🇺🇸 **English** (Standard)
- 🇵🇰 **Urdu** (Native Support with RTL)

---

<p align="center">
  <b>ShifaHub: Empowering the Future of Healthcare Management.</b><br>
  Designed for speed. Built for scale. Trusted for security.
</p>
