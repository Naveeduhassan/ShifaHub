ShifaHub Reports & Analytics Architecture
1. The "Real-Time" Reporting Engine
Unlike traditional legacy software that requires "Day End" processing to update records, ShifaHub uses a Real-Time Reporting Engine.

Architecture: The system is built on Atomic Transactions. When a single medicine is sold, the system simultaneously updates:
Inventory Quantities (Stock Level)
Sales Log (Revenue Record)
Customer Ledger (If Credit)
Cash Till (If Cash)
Benefit: "What you see is what is happening right now." A store owner can see the exact Net Profit at 2:00 PM without waiting for the shop to close.
2. Core Reporting Modules
A. Sales Analytics (The Revenue Engine)
Daily/Monthly Sales: Visual graphs showing revenue trends.
Data Point: 
Sum(Sale.totalAmount)
 grouped by Date.
Profitability Analysis:
Gross Profit: Sale Price - Purchase Price.
Net Profit: Gross Profit - Operational Expenses.
Logic: The system calculates profit per transaction using the FIFO (First-In, First-Out) method to determine the exact cost of the specific batch sold.
Top Performing Products:
Logic: Aggregates sales volume by MedicineID to identify "Fast Movers" (Cash Cows) vs. "Dead Stock".
B. Inventory Intelligence (The Asset Engine)
Stock Valuation:
Method: Weighted Average Cost (WAC).
Why: Buying the same medicine at different prices (e.g., Batch A @ $10, Batch B @ $12) creates complexity. WAC smoothes this out to give a true "Asset Value" of the shelf.
Expiry Risk Dashboard:
Alerts: "Red Zone" (Expired), "Orange Zone" (Expiring in 30 days), "Yellow Zone" (Expiring in 90 days).
Action: One-click "Return to Supplier" directly from the report to save money.
Restock Recommendations (The "PO Builder"):
Algorithm: Sales Velocity. The system looks at the last 30 days of sales to calculate "Daily Usage".
Prediction: 
(Daily Usage * 15 Days) - Current Stock = Reorder Quantity
. It tells you exactly what to buy to last for the next 2 weeks.
C. Financial Health (The "CFO" Module)
Khata 2.0 (Accounts Receivable):
Customer Statements: A professional PDF generated in one click.
Flow: Opening Balance + New Debts - 
Payments
 = Closing Balance.
Risk Report: List of customers exceeding their Credit Limit or with low Trust Scores.
Supplier Ledger (Accounts Payable):
Payable Aging: "Who do I owe money to?" sorted by due date.
Purchase History: A log of every delivery, linked to specific batches.
Expense Tracking:
Categorized expenses (Rent, Salaries, Electricity) that are automatically deducted from Gross Profit to show the real "Take Home" money.
3. Operational Workflows
The "One-Click" Statement
Problem: Writing out a customer's bill by hand from a paper notebook takes 20 minutes and is prone to errors.
Workflow:
Go to Customer Profile.
Click "Generate Statement".
Select Date Range (e.g., "Last Month").
Result: Instant PDF download ready to share via WhatsApp.
The "End-of-Day" (EOD) Closing
Problem: Counting cash and matching it with sales slips is tedious.
Workflow:
Owner opens "Daily Report".
System shows: "Cash in Till should be: $50,000".
Owner counts physical cash.
If match -> "Close Day". If mismatch -> System logs "Discrepancy" for audit.
4. Data Logic Deep Dive
Weighted Average Cost (WAC)
When a new batch is added:

New Avg Price = ((Current Stock * Current Avg) + (New Qty * New Price)) / (Current Stock + New Qty)

Why it matters: It prevents profit spikes/drops just because you sold a cheaper or expensive batch. It stabilizes your financial reporting.
Credit Guardrails
Before every sale:

IF (Customer.Balance + NewBill) > Customer.CreditLimit THEN Block Sale

Why it matters: It proactively stops "Bad Debt" before it happens, acting as an automated Credit Manager.
Atomic Ledger Commit
When a payment is received:

Transaction { Update Ledger Entry, Update Customer Balance, Update Daily Cash }

Why it matters: If the internet cuts out halfway, none of these happen. This ensures your accounts and cash never drift out of sync.
