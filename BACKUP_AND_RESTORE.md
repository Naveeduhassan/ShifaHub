ShifaHub Backup & Restore System
User Documentation & Guide
Version: 3.0
Last Updated: January 29, 2026
Document Type: User Guide & Technical Reference

Table of Contents
Introduction
System Overview
Key Features
Getting Started
User Guide
Best Practices
Technical Specifications
Troubleshooting
FAQ
Introduction
Purpose
The ShifaHub Backup & Restore system is an enterprise-grade data protection solution designed to safeguard your pharmacy's critical business data. This system ensures business continuity by providing automated and manual backup capabilities, enabling rapid disaster recovery and data restoration.

Who Should Use This Feature?
Store Owners: Primary users responsible for data protection
Senior Managers: Authorized personnel with backup permissions
IT Administrators: Technical staff managing system maintenance
Business Value
Risk Mitigation: Protect against data loss from hardware failure, human error, or cyber attacks
Regulatory Compliance: Meet legal requirements for data retention and recovery
Operational Continuity: Minimize downtime and maintain business operations
Peace of Mind: Ensure your business-critical data is always recoverable
System Overview
Dual-Tier Backup Architecture
ShifaHub implements a sophisticated two-tier backup strategy:

1. Automated Scheduled Backups
Frequency: Weekly (Every Sunday)
Time: 3:00 AM server time
Trigger: Automated via cron job
Designation: Tagged as "AUTO"
User Action: None required
2. Manual On-Demand Backups
Frequency: User-initiated
Time: Anytime during business hours
Trigger: Click "Create Backup Now" button
Designation: Tagged as "MANUAL"
User Action: Required
Data Coverage
Each backup captures a comprehensive snapshot of 11 critical database collections:

Collection	Description	Records Included
Medicines	Complete inventory database	All products, SKUs, pricing, stock levels
Sales	Transaction history	All invoices, line items, payment records
Customers	Customer database	Contact info, purchase history, profiles
Customer Ledgers	Financial records	Payments, credits, balances, transactions
Suppliers	Vendor information	Contact details, terms, relationships
Supplier Ledgers	Payables tracking	Purchase payments, outstanding balances
Purchases	Procurement records	Purchase orders, receipts, costs
Returns	Refund management	Return transactions, reasons, refunds
Expenses	Operating costs	All business expenses, categorized
Audit Logs	Activity tracking	User actions, timestamps, changes
Notifications	System alerts	Low stock, expiry warnings, reminders
Key Features
1. Military-Grade Security
SHA-256 Cryptographic Hashing
Every backup generates a unique cryptographic hash
Ensures data integrity and tamper detection
Any corruption is immediately identifiable
Hash stored in backup metadata for verification
Gzip Compression
Industry-standard compression algorithm
Reduces backup size by approximately 80%
Typical backup: 10MB → 2MB compressed
Faster downloads and reduced storage costs
Store Isolation
Multi-tenant architecture with complete data separation
Each store's backups stored in isolated directories
Format: backups/[storeId]/
Prevents cross-contamination between stores
2. Intelligent Storage Management
Smart Cleanup Policy
Automatically retains the 10 most recent backups
Older backups deleted automatically
Ensures adequate recovery points without storage bloat
Configurable retention policy (default: 10 backups)
File Naming Convention
backup-[trigger]-[timestamp].json.gz
Examples:
backup-manual-2026-01-29T19-30-00-000Z.json.gz
backup-scheduled-2026-01-26T03-00-00-000Z.json.gz
3. Permission-Based Access Control
Action	Required Permission	Typical Role
List Backups	manage_staff or delete_records	Manager, Owner
Create Manual Backup	manage_staff	Manager, Owner
Download Backup	manage_staff	Manager, Owner
Restore Backup	delete_records	Owner only
4. Comprehensive Audit Trail
Every backup operation is logged:

Backup Creation: Who created it, when, file size, hash
Backup Restoration: Who restored, which file, timestamp
Metadata Tracking: Full context for compliance and investigation
Getting Started
Prerequisites
Active ShifaHub account with store owner or manager role
Appropriate permissions (manage_staff for backups, delete_records for restore)
Stable internet connection for downloads
Accessing the Backup System
Step 1: Login to ShifaHub

1. Navigate to your ShifaHub URL (e.g., https://your-pharmacy.shifahub.com)
2. Enter your credentials
3. Click "Login"
Step 2: Navigate to Settings

1. Locate the sidebar navigation menu
2. Click on "Settings" (gear icon)
3. You'll see multiple tabs at the top
Step 3: Open Backup & Restore Tab

1. Click the "Backup & Restore" tab
2. You'll see a warning banner (this is normal)
3. Below that, the backup interface loads
User Guide
Task 1: Creating a Manual Backup
When to Create Manual Backups:

Before major system updates or migrations
Before bulk data imports (e.g., 1000+ products)
At financial period ends (month, quarter, year)
Before training sessions with new staff
Before significant inventory adjustments
Prior to integration with third-party systems
Instructions:

Locate the Button

Find the blue button labeled "Create Backup Now"
It's positioned in the top-right area of the interface
Initiate Backup

Click "Create Backup Now"
Button shows loading spinner
Process typically takes 5-15 seconds
Confirm Success

Green success toast appears: "Manual backup created successfully!"
New backup appears at the top of the list
Look for the (Manual) badge
Verify Backup

Check the date/time stamp
Verify file size is reasonable (typically 1-5 MB)
Note the filename for your records
Example Scenario:

Date: January 29, 2026
Time: 7:30 PM
Action: Year-end inventory audit about to begin
Solution: Create manual backup before audit starts
Result: Backup created: backup-manual-2026-01-29T19-30-00-000Z.json.gz
Task 2: Viewing Available Backups
Understanding Backup Cards:

Each backup displays as a card with the following information:

┌────────────────────────────────────────────┐
│  [📄]  Jan 29, 2026, 7:30 PM              │
│        2.4 MB  (Manual)                    │
│                                             │
│        [⬇ Download] [🔄 Restore]           │
└────────────────────────────────────────────┘
Card Elements:

Icon: File icon (changes color on hover)
Date/Time: When backup was created
File Size: Storage space used
Badge: (Manual) or (Auto)
Actions: Download and Restore buttons
Sorting:

Most recent backups appear first
Chronological order (newest to oldest)
Task 3: Downloading a Backup
Use Cases:

Monthly archival for external storage
Preparing for server migration
Creating off-site disaster recovery copies
Meeting compliance requirements
Long-term data retention
Instructions:

Select Backup

Browse the list of available backups
Identify the backup you want to download
Note the date to ensure it's the correct one
Click Download

Find the gray "Download" button (download icon)
Click once
Browser's download manager triggers
Save File

File saves to your default Downloads folder
Filename: backup-[type]-[timestamp].json.gz
File type: Gzip compressed JSON
Store Securely

Recommended Storage Options:
External hard drive (disconnected when not in use)
Cloud storage (Google Drive, Dropbox, OneDrive)
USB flash drive (encrypted recommended)
Network Attached Storage (NAS)
Enterprise backup service
Label and Organize

Folder Structure Example:
ShifaHub-Backups/
├── 2026/
│   ├── January/
│   │   ├── backup-manual-2026-01-29.json.gz
│   │   └── backup-scheduled-2026-01-26.json.gz
│   └── February/
Security Note:

Backup files contain sensitive business data. Store them encrypted and limit access to authorized personnel only.

Task 4: Restoring from Backup (Critical Operation)
⚠️ DANGER ZONE WARNING

Restoring a backup is an IRREVERSIBLE operation that will:

DELETE all current data in your store
REPLACE it entirely with backup data
CANNOT BE UNDONE
Only proceed if you are absolutely certain and understand the consequences.

When to Restore:

Database corruption detected
Critical data accidentally deleted
Ransomware attack recovery
Failed update rollback
Testing/training environment reset
When NOT to Restore:

Minor data entry errors (use edit features instead)
Single record issues (manually fix)
Uncertainty about the situation (consult support first)
Pre-Restoration Checklist:

[ ] Identify the EXACT backup you need (verify date/time)
[ ] Confirm this backup contains the data you want
[ ] Notify all staff members (system will be unavailable briefly)
[ ] Close all point-of-sale operations
[ ] Ensure no one is making transactions
[ ] Have authorization from store owner
[ ] Prepare to verify data after restoration
Restoration Procedure:

Step 1: Select Backup

Carefully review the date and time
Ensure it's the correct restore point
Double-check the badge (Manual or Auto)
Step 2: Initiate Restore

Click the red "Restore" button
A modal dialog appears with a warning icon
Step 3: Read the Warning

Modal displays:
"Are you absolutely sure?"
"This action is irreversible. It will overwrite all current 
medicines, sales, and records with the data from this backup."
Step 4: Type Confirmation

Text input field appears
Type: RESTORE (must be ALL CAPS)
The "Proceed Restore" button activates
Step 5: Execute Restoration

Click "Proceed Restore"
Loading spinner appears
Do NOT close browser or navigate away
Step 6: Backend Processing The system performs the following operations:

1. Verify backup file exists
2. Decompress Gzip archive
3. Validate storeId matches (security check)
4. Begin data wipe:
   - Delete medicines ✓
   - Delete sales ✓
   - Delete customers ✓
   - Delete ledgers ✓
   - Delete all 11 collections ✓
5. Re-insert backup data:
   - Insert medicines ✓
   - Insert sales ✓
   - Insert customers ✓
   - Insert ledgers ✓
   - Insert all 11 collections ✓
6. Create audit log entry ✓
7. Complete restoration ✓
Step 7: Success Notification

Message: "Data restored successfully. Please refresh your browser."
System has completed restoration
Step 8: Refresh Browser

Press F5 or Ctrl+R (Windows)
Press Cmd+R (Mac)
Page reloads with restored data
Step 9: Verify Restoration

Critical Verification Checklist:

[ ] Dashboard Summary
    [ ] Total medicines count matches expected
    [ ] Sales figures align with backup date
    [ ] Revenue totals are correct
[ ] Inventory
    [ ] Sample medicines present
    [ ] Stock levels accurate
    [ ] Expiry dates correct
[ ] Sales History
    [ ] Latest sale matches backup date
    [ ] No sales after backup date
    [ ] Invoice numbers sequential
[ ] Customer Ledgers
    [ ] Balances accurate
    [ ] Recent payments visible
    [ ] Transaction history complete
[ ] Staff & Audit Logs
    [ ] Restoration log entry exists
    [ ] Staff list complete
    [ ] Permissions intact
Post-Restoration Actions:

Notify all staff that system is back online
Resume normal operations
Investigate root cause of data loss
Update disaster recovery documentation
Create a new manual backup as a checkpoint
Best Practices
Daily Operations
Automated Backups
No Action Required: Let the system handle weekly backups
Verify Weekly: Check every Monday that Sunday's backup exists
Monitor Storage: Ensure server has adequate disk space
Manual Backups
Create before any risky operation
Don't over-backup (clutters the list)
Use meaningful naming context (the timestamp is added automatically)
Monthly Routines
First Monday of Each Month:

Review all backups from previous month
Download at least one backup from the month
Store on external media with proper labeling
Test backup file (verify it's not corrupted)
Update backup log/spreadsheet
Backup Log Template:

Date       | Backup Type | File Size | Stored Location        | Verified
-----------|-------------|-----------|------------------------|----------
2026-01-29 | Manual      | 2.4 MB    | Google Drive, USB-A    | ✓
2026-01-26 | Auto        | 2.1 MB    | External HDD           | ✓
Quarterly Reviews
Every 3 Months:

Audit who has backup/restore permissions
Review restoration procedure with key staff
Test a restoration in a safe environment
Update disaster recovery plan
Verify compliance with data retention policies
Annual Actions
Once Per Year:

Conduct full disaster recovery drill
Test restoration from oldest backup
Review and update backup retention policy
Archive critical backups to cold storage
Document lessons learned
Technical Specifications
API Endpoints
List Backups
GET /api/backups
Authorization: Bearer {token}
Response: { backups: [...] }
Create Manual Backup
POST /api/backups/create
Authorization: Bearer {token}
Response: { msg: "Manual backup created successfully", fileName: "..." }
Download Backup
GET /api/backups/download/:fileName
Authorization: Bearer {token}
Response: Binary file stream
Restore Backup
POST /api/backups/restore
Authorization: Bearer {token}
Body: { fileName: "backup-manual-2026-01-29T19-30-00-000Z.json.gz" }
Response: { msg: "Data restored successfully..." }
Automated Backup Schedule
Cron Configuration:

Expression: 0 3 * * 0
Translation: At 03:00 AM, every Sunday
Breakdown:

0 - Minute (03:00)
3 - Hour (3 AM)
* - Day of month (any)
* - Month (any)
0 - Day of week (Sunday)
Storage Structure
project-root/
├── backups/
│   ├── [storeId-1]/
│   │   ├── backup-scheduled-2026-01-26T03-00-00-000Z.json.gz
│   │   ├── backup-manual-2026-01-29T19-30-00-000Z.json.gz
│   │   └── ... (up to 10 backups)
│   ├── [storeId-2]/
│   │   └── ...
│   └── [storeId-N]/
Backup File Structure
{
  "metadata": {
    "storeId": "507f1f77bcf86cd799439011",
    "storeName": "Central Pharmacy",
    "backupDate": "2026-01-29T19:30:00.000Z",
    "trigger": "MANUAL",
    "version": "3.0",
    "hash": "a3f2bc9d8e7f6a5b4c3d2e1f0..."
  },
  "data": {
    "medicines": [...],
    "sales": [...],
    "customers": [...],
    "ledger": [...],
    "auditLogs": [...],
    "expenses": [...],
    "suppliers": [...],
    "supplierLedger": [...],
    "purchases": [...],
    "returns": [...],
    "notifications": [...]
  }
}
Troubleshooting
Problem: "Create Backup Now" Button Doesn't Work
Symptoms:

Button click has no effect
No loading spinner appears
No error message
Possible Causes:

Insufficient permissions
Network connectivity issues
Server storage full
Browser cache issues
Solutions:

1. Verify permissions:
   - Check you have "manage_staff" permission
   - Contact owner to grant access
2. Check network:
   - Verify internet connection
   - Try refreshing the page
   - Check browser console for errors (F12)
3. Contact administrator:
   - Server may be out of disk space
   - Backend service may be down
Problem: Backup Download Fails
Symptoms:

Click downloads nothing
Browser blocks download
File corrupted after download
Solutions:

1. Browser pop-up blocker:
   - Allow pop-ups for ShifaHub domain
   - Check browser settings
2. Re-login:
   - Session may have expired
   - Log out and log back in
3. Different browser:
   - Try Chrome, Firefox, or Edge
   - Update browser to latest version
4. Direct download:
   - Right-click download button
   - Select "Save link as..."
Problem: Restoration Fails with "Unauthorized backup source"
Symptoms:

Error message during restoration
Cannot restore specific backup
Cause:

You're attempting to restore a backup from a different store
Solution:

This is a security feature. You can ONLY restore backups that belong to YOUR store.
1. Verify you selected the correct store in the dropdown (if multi-store)
2. Ensure the backup file is from your store
3. Contact support if you believe this is an error
Problem: Backup List is Empty
Symptoms:

No backups displayed
Empty state message shown
Solutions:

1. First-time setup:
   - No backups exist yet
   - Create your first manual backup
   - Wait for Sunday 3 AM for automated backup
2. Permission issue:
   - You may not have permission to view backups
   - Contact store owner
3. Wrong store selected:
   - If multi-store, verify correct store in dropdown
Problem: Restoration Doesn't Complete
Symptoms:

Loading spinner runs forever
No success/error message
Browser appears frozen
Solutions:

1. Wait patiently:
   - Large databases take 1-3 minutes
   - Don't refresh or close browser
2. Check server status:
   - Backend may be processing
   - Wait 5 minutes, then refresh
3. Contact support:
   - Provide backup filename
   - Note exact time restoration was attempted
FAQ
General Questions
Q: How often should I create manual backups? A: Before any significant operation: system updates, bulk imports, month-end closing, staff training, or configuration changes.

Q: How many backups can I have? A: The system keeps the 10 most recent backups automatically. Older ones are deleted to save space.

Q: Can I restore a backup from a different store? A: No, this is prevented for security. Each store can only restore its own backups.

Q: How long does restoration take? A: Typically 30 seconds to 2 minutes, depending on database size.

Q: Will staff be notified when I restore? A: No automatic notification. You should manually inform all staff before restoring.

Technical Questions
Q: What format are backup files? A: Gzip-compressed JSON (.json.gz extension).

Q: Can I manually edit a backup file? A: Not recommended. The SHA-256 hash will fail, and restoration will be rejected.

Q: What happens if the cron job fails? A: Check server logs. Ensure the backend is running and the database is connected.

Q: Can I change the backup schedule? A: Yes, but requires backend configuration. Contact your system administrator.

Q: How much storage do backups use? A: Typically 1-5 MB per backup (compressed). Total: ~50 MB for 10 backups.

Security Questions
Q: Are backups encrypted? A: Files are compressed but not encrypted by default. Store downloaded backups in encrypted storage for additional security.

Q: Who can access backups? A: Only users with "manage_staff" or "delete_records" permissions.

Q: What if an unauthorized person restores a backup? A: The action is logged in audit trails with user ID and timestamp for investigation.

Q: Can I recover a deleted backup? A: Once auto-deleted (after 10th backup), it's permanently removed. Download important backups for external storage.

Support & Contact
Getting Help
Priority 1 - Critical (Data Loss/System Down):

Contact: 
emergency@shifahub.com
Phone: +1-XXX-XXX-XXXX
Expected Response: 1 hour
Priority 2 - High (Backup Issues):

Contact: 
support@shifahub.com
Expected Response: 4 hours
Priority 3 - Normal (General Questions):

Contact: 
help@shifahub.com
Knowledge Base: docs.shifahub.com
Expected Response: 24 hours
Document History
Version	Date	Changes	Author
3.0	2026-01-29	Complete rewrite with manual backup feature	Development Team
2.0	2025-12-15	Added SHA-256 hashing	Development Team
1.0	2025-11-01	Initial backup system	Development Team
Appendix
Glossary
Term	Definition
Backup	A copy of your database at a specific point in time
Restoration	The process of replacing current data with backup data
Cron Job	Automated task scheduled to run at specific times
Gzip	Compression algorithm to reduce file size
SHA-256	Cryptographic hash function for data integrity
Audit Trail	Log of all user actions for compliance and investigation
© 2026 ShifaHub. All rights reserved.

This document is confidential and intended for authorized ShifaHub users only.
M
