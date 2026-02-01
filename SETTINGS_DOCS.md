# 🏥 ShifaHub SaaS: The Master Configuration & Optimization Guide

Welcome to the definitive manual for the ShifaHub Pharmacy Management System. This guide doesn't just list settings—it explains the **mathematics**, **workflows**, and **hardware logic** that power your pharmacy.

---

## 🗺️ System Navigation
ShifaHub is designed for speed. You can toggle between two primary navigation modes:
- **Sidebar Layout**: Recommended for high-resolution monitors. Keeps all modules (Sales, Inventory, Returns) accessible with one click.
- **Top Navbar**: Optimized for smaller screens or specialized POS hardware. Maximizes vertical space for long sales lists.

---

## 🏷️ Store Profile & Legal Compliance
This is the "Brain" of your store. Every field here affects your legal standing and auditability.

### 🏢 Identity Details
- **NTN (National Tax Number)**: Your store's unique tax ID.
- **GST Number**: If your pharmacy is GST-registered, this number will appear in the header of every "Mall Grade" invoice.
- **Drug License (DL)**: Can be added to the **Receipt Footer** or **Address** field to ensure you meet healthcare regulations.

### 🌍 Regional & Regional Standards
- **Language (Urdu/English)**: A total system flip. ShifaHub isn't just translated; it's **Bi-Directional (RTL)**. When you switch to Urdu, the entire interface mirrors to follow natural reading patterns.
- **Default Report Range**: Controls the initial data view in Analytics. 
  - *Daily (1)*: Best for high-traffic retail.
  - *Weekly (7)*: Best for distribution and stock management.

---

## 🧾 Point of Sale (POS) & Hardware Optimization
ShifaHub transforms standard hardware into a professional "Mall Grade" POS system.

### 📸 Scanner Intelligence
- **Mobile Cam Scanner**: Uses advanced computer vision to turn any smartphone into a scanner. Ideal for pharmacies without dedicated hardware.
- **Handheld Scanner (Pro Mode)**:
  - **Standard**: Good for occasional scans.
  - **Pro (Lens Fast Scan)**: Optimized for 0ms latency. It listens for hardware "Keyboard Wedge" signals and processes barcodes instantly, allowing you to scan 50+ items in seconds.

### 🛡️ Compliance & Fraud Prevention
- **Verification QR Code**: Every printed receipt contains a unique digital fingerprint. If a customer brings a fake receipt, scanning this code in your system will verify if the transaction actually exists.
- **Show Logo**: Higher trust. A logo at the top of the receipt increases your brand value and makes the receipt look professional in malls.

---

## 📦 Inventory & Stock Mathematics
How ShifaHub manages your medicines behind the scenes.

### ⚖️ Unit Conversion Logic
ShifaHub uses **Tablet-Level Normalization**.
- **The Box Factor**: You buy in Boxes, sell in Strips, and sometimes give single Tablets.
- **Normalization**: If a box has 10 strips and each strip has 10 tablets, ShifaHub stores the stock as **100 Base Units**.
- **Logic**: When you sell 1 strip, the system automatically subtracts **10 Base Units**. You never have to worry about "partial boxes" again.

### ⌛ Batch & Expiry Management (FIFO/FEFO)
The system uses **First-Expired, First-Out (FEFO)**:
1. When you sell a medicine, ShifaHub automatically scans all batches.
2. It picks the batch with the **nearest expiry date**.
3. It "snapshots" that batch's **Purchase Price** into the sale record for accurate profit calculation.

---

## 💰 Financial Intelligence & Tax Logic
ShifaHub acts as your automated accountant.

### 📉 Profit Calculation Method
- **Average Cost**: Smooths out price changes from suppliers.
- **FIFO (First-In, First-Out)**: Essential for volatile markets.
- **Formula**: `Gross Profit = Net Sales Revenue - COGS (Cost of Goods Sold)`. 
  - *COGS is calculated using the snapshotted purchase price of the specific batch sold.*

### 📑 Tax Snapshots
ShifaHub handles triple-layered taxation:
1. **GST (General Sales Tax)**
2. **Advance Tax** (Deducted at source)
3. **Sale Tax** (Local/Regional)
- **Snapshot Logic**: Tax rates are captured at the **exact moment of sale**. If you change your tax settings tomorrow, your old sales records remain accurate and legally valid.

---

## 📊 Data Flow Diagram
```mermaid
graph TD
    A[Supplier Purchase] -->|Adds Batch| B(Inventory)
    B -->|FEFO Logic| C{Sales POS}
    C -->|Snapshot| D[Sale Record]
    D -->|COGS| E[Profit & Loss Report]
    D -->|Aggregated| F[Tax Audit Report]
    D -->|Staff ID| G[Staff Performance]
```

---

## 💾 Data Safety & Disaster Recovery
- **Weekly Auto-Backups**: ShifaHub automatically backs up your entire database every Sunday.
- **Manual Backups**: You can download a "snapshot" before making major inventory edits.
- **Restoration**: To restore, you must type **"RESTORE"** to confirm. This protection prevents accidental data loss.

---

> [!IMPORTANT]
> **Pharmacy Owner Workflow**:
> 1. Set your **GST/NTN** first for legal safety.
> 2. Enable **Handheld Scanner Pro Mode** for fast billing.
> 3. Set your **Low Stock Threshold** to 20 for vital medicines to ensure you never go "Out of Stock."
> 4. Use **FIFO** for accurate tax reporting during inflation.

---
*Documentation Version: 4.1 | Last Updated: 2026-01-30*
