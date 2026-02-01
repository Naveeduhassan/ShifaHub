// controllers/saleController.js
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { createNotification } from '../services/notificationService.js';
import Customer from '../models/Customer.js';
import CustomerLedger from '../models/CustomerLedger.js';
import { logAudit } from '../services/auditService.js';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import path from 'path';
import Store from '../models/Store.js';

// ✅ Create Sale (FIFO Batch Management)
export const createSale = async (req, res) => {
    const { customerName, customerEmail, customerPhone, customerId, items, paidAmount, paymentMethod = 'cash', discountAmount = 0, discountPercentage = 0, paymentStatus = 'Paid', doctorName, patientDetails, notes, taxAmount = 0, paymentReference } = req.body;
    const { storeId, id: userId } = req.user;

    try {
        const store = await Store.findById(storeId);
        const isRtl = store?.language === 'ur';

        if (!items?.length) throw new Error('Items required');
        if (paidAmount === undefined || paidAmount < 0) throw new Error('Valid paid amount required');


        let subtotal = 0;
        let totalGstAmount = 0;
        let totalAdvanceTaxAmount = 0;
        let totalSaleTaxAmount = 0;
        const finalSaleItems = [];

        // Process each requested item
        for (const reqItem of items) {
            const medicine = await Medicine.findOne({ _id: reqItem.medicineId, storeId });
            if (!medicine) throw new Error(`Medicine not found (ID: ${reqItem.medicineId})`);

            // ✅ Flexible Unit Conversion
            const { unit = 'tablet' } = reqItem; // Default to base unit if not specified
            const { perBox = 1, perStrip = 1 } = medicine.packing || {};
            const totalBaseFactor = perBox * perStrip;

            let qtyNeededInBase = reqItem.quantity; // Default assumption: quantity is in base units

            // Convert Input Quantity to Base Units (Tablets)
            if (unit === 'box' || unit === medicine.packing?.unit?.toLowerCase()) {
                qtyNeededInBase = reqItem.quantity * totalBaseFactor;
            } else if (unit === 'strip' || unit === medicine.packing?.subUnit?.toLowerCase()) {
                qtyNeededInBase = reqItem.quantity * perStrip;
            }

            if (medicine.totalStock < qtyNeededInBase) {
                throw new Error(`Insufficient stock for ${medicine.name}. Available Base Units: ${medicine.totalStock}, Requested: ${qtyNeededInBase}`);
            }

            // FIFO Logic: Sort batches by expiry date (oldest first)
            const activeBatches = medicine.batches
                .filter(b => b.quantity > 0)
                .sort((a, b) => new Date(a.expiry) - new Date(b.expiry));

            let remainingQtyToFill = qtyNeededInBase;

            for (const batch of activeBatches) {
                if (remainingQtyToFill <= 0) break;

                const take = Math.min(batch.quantity, remainingQtyToFill);

                // Update the actual batch in the medicine document
                const batchIndex = medicine.batches.findIndex(b => b._id.equals(batch._id));
                if (batchIndex === -1) continue;

                medicine.batches[batchIndex].quantity -= take;
                remainingQtyToFill -= take;

                // ✅ Calculate Price for the "Taken" amount (in Base Units)
                // Batch Price is typically for a BOX (the largest unit) or the purchase unit.
                // We assume batch.salePrice is for the "Unit" (Box).
                // So Base Price = batch.salePrice / totalBaseFactor.

                const baseUnitPrice = batch.salePrice / (totalBaseFactor || 1);

                // ✅ Profit Calculation Method Support
                // Default: FIFO/FEFO uses batch purchase price. Average uses medicine global average.
                let basePurchasePrice = batch.purchasePrice / (totalBaseFactor || 1);
                if (store?.financialSettings?.profitCalculationMethod === 'Average' && medicine.averagePurchasePrice > 0) {
                    basePurchasePrice = medicine.averagePurchasePrice;
                }

                const lineGrossTotal = take * baseUnitPrice;

                // ✅ Individual Tax Calculations (Effective at time of sale)
                const gstRate = batch.gst || medicine.gst || 0;
                const advanceTaxRate = batch.advanceTax || medicine.advanceTax || 0;
                const saleTaxRate = batch.saleTax || medicine.saleTax || 0;

                const gstAmt = (lineGrossTotal * gstRate) / 100;
                const advTaxAmt = (lineGrossTotal * advanceTaxRate) / 100;
                const sTaxAmt = (lineGrossTotal * saleTaxRate) / 100;

                const lineTaxTotal = gstAmt + advTaxAmt + sTaxAmt;

                subtotal += lineGrossTotal;
                totalGstAmount += gstAmt;
                totalAdvanceTaxAmount += advTaxAmt;
                totalSaleTaxAmount += sTaxAmt;

                finalSaleItems.push({
                    medicineId: medicine._id,
                    name: medicine.name,
                    batchNumber: batch.batchNumber,
                    salePrice: baseUnitPrice, // Store Unit Price (per tablet)
                    purchasePrice: basePurchasePrice,
                    quantity: take, // Storing Base Quantity (Tablets)
                    unit: 'tablet', // Normalized to tablet for record keeping
                    originalUnit: unit, // Track what they asked for
                    taxRate: (gstRate + advanceTaxRate + saleTaxRate), // Aggregate Rate
                    taxAmount: lineTaxTotal, // Aggregate Amount
                    gstRate,
                    advanceTaxRate,
                    saleTaxRate,
                    gstAmount: gstAmt,
                    advanceTaxAmount: advTaxAmt,
                    saleTaxAmount: sTaxAmt,
                    total: lineGrossTotal, // This is gross. Grand total calculated later.
                    expiry: batch.expiry
                });
            }

            // Add to sales history
            medicine.salesHistory.push({
                date: new Date(),
                quantity: reqItem.quantity,
                salePrice: medicine.currentSalePrice || 0,
                totalRevenue: reqItem.quantity * (medicine.currentSalePrice || 0)
            });

            // Save the medicine updates
            await medicine.save();

            // Low Stock Checks
            if (medicine.totalStock <= medicine.minStock && store?.notificationSettings?.lowStockAlerts !== false) {
                try {
                    await createNotification({
                        storeId,
                        recipientId: store?.ownerId,
                        type: 'low-stock',
                        title: isRtl ? 'اسٹاک کم ہے' : 'Low Stock Alert',
                        message: `${medicine.name} is running low (Remaining: ${medicine.totalStock})`,
                        actionUrl: '/dashboard/medicines',
                        severity: 'warning'
                    });
                } catch (e) { /* ignore notification error */ }
            }
        }

        // Financials
        let discount = 0;
        if (discountPercentage > 0) {
            discount = (subtotal * discountPercentage) / 100;
        } else {
            discount = parseFloat(discountAmount) || 0;
        }

        const totalTax = totalGstAmount + totalAdvanceTaxAmount + totalSaleTaxAmount;
        const total = Math.max(0, subtotal + totalTax - discount);
        const changeDue = Math.max(0, paidAmount - total);

        // ✅ Pro Feature: Credit Limit Check (LimitExceededError)
        if (customerId && (paymentStatus === 'Credit' || paidAmount < total)) {
            const customer = await Customer.findById(customerId);
            // Use customer specific limit if > 0, otherwise fallback to store global limit
            const effectiveLimit = (customer && customer.creditLimit > 0) ? customer.creditLimit : (store?.financialSettings?.creditSaleLimit || 0);

            if (effectiveLimit > 0) {
                const newDebt = total - paidAmount;
                const projectedBalance = (customer?.outstandingBalance || 0) + newDebt;

                // Allow override if 'force' flag is sent, or throw error
                if (projectedBalance > effectiveLimit && !req.body.forceCreditOverride) {
                    throw new Error(`LimitExceededError: Credit Limit is ${effectiveLimit}. Projected Balance: ${projectedBalance}. Manager override required.`);
                }
            }
        }

        // Fetch user to get employeeId
        const user = await User.findById(userId);

        // Professional Snapshot: "Name (ID)" or "Name (Role)"
        let staffSnapshot = user?.name || 'Unknown';
        if (user?.employeeId) {
            staffSnapshot += ` (${user.employeeId})`;
        } else if (user?.role) {
            staffSnapshot += ` (${user.role.toUpperCase()})`;
        }

        const sale = new Sale({
            storeId,
            customerName: customerName || 'Guest',
            customerEmail,
            customerPhone,
            items: finalSaleItems,
            subtotal,
            discountAmount: discount,
            discountPercentage,
            total,
            paidAmount,
            changeDue,
            paymentMethod,
            paymentStatus,
            isSynced: true,
            customerId: customerId || null,
            createdBy: userId,
            salesmanEmployeeId: staffSnapshot,
            salesmanName: user?.name || 'Unknown',
            invoiceNumber: `INV-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
            doctorName,
            patientDetails,
            notes,
            taxAmount: totalTax,
            gstAmount: totalGstAmount,
            advanceTaxAmount: totalAdvanceTaxAmount,
            saleTaxAmount: totalSaleTaxAmount,
            paymentReference
        });

        await sale.save();

        // --- Ledger & Customer Integration ---
        const { autoCreateCustomer } = req.body;
        let effectiveCustomerId = customerId;

        // Auto-Link or Auto-Create Customer if name/phone provided but no ID
        if (!effectiveCustomerId && customerPhone && customerName && (customerName !== 'Guest')) {
            try {
                // Professional Search: Match by phone first, then email if provided
                let customer = await Customer.findOne({
                    storeId,
                    $or: [
                        { phone: customerPhone },
                        ...(customerEmail ? [{ email: customerEmail }] : [])
                    ]
                });

                if (customer) {
                    effectiveCustomerId = customer._id;
                } else if (autoCreateCustomer !== false) {
                    // Only Auto-Create if enabled or not explicitly disabled
                    // Typically for credit sales, we WANT a record
                    customer = new Customer({
                        storeId,
                        name: customerName,
                        phone: customerPhone,
                        email: customerEmail,
                        customerType: (total > paidAmount) ? 'Credit' : 'Regular'
                    });
                    await customer.save();
                    effectiveCustomerId = customer._id;
                }

                if (effectiveCustomerId) {
                    // Update sale with the found/created customer ID
                    sale.customerId = effectiveCustomerId;
                    await sale.save();
                }
            } catch (custErr) {
                console.error('Auto-Customer Creation/Linking Failed:', custErr.message);
            }
        }

        if (effectiveCustomerId) {
            try {
                const customer = await Customer.findById(effectiveCustomerId);
                if (customer) {
                    const balanceChange = total - paidAmount;

                    const ledgerDescription = balanceChange > 0
                        ? `Sale (Credit): ${sale.invoiceNumber}`
                        : `Sale (Paid): ${sale.invoiceNumber}`;

                    const ledgerEntry = new CustomerLedger({
                        storeId,
                        customerId: effectiveCustomerId,
                        saleId: sale._id,
                        type: 'Sale',
                        description: ledgerDescription,
                        totalAmount: total,
                        paidAmount: Math.min(total, paidAmount),
                        balance: balanceChange,
                        runningBalance: (customer.outstandingBalance || 0) + balanceChange,
                        createdBy: userId,
                        date: new Date()
                    });
                    await ledgerEntry.save();

                    // Update Customer cache with real-time data
                    customer.outstandingBalance = (customer.outstandingBalance || 0) + balanceChange;
                    customer.totalPurchases += total;
                    customer.paidAmount += Math.min(total, paidAmount);
                    customer.discount = (customer.discount || 0) + (discount || 0); // ✅ Fix: Track discount
                    customer.lastPurchaseDate = new Date();

                    // Add to medicine history for the customer profile
                    sale.items.forEach(item => {
                        customer.medicineHistory.push({
                            name: item.name,
                            quantity: item.quantity,
                            price: item.salePrice,
                            date: new Date(),
                            invoiceNumber: sale.invoiceNumber
                        });
                    });

                    // Update customer type if they have debt
                    if (customer.outstandingBalance > 0 && customer.customerType === 'Regular') {
                        customer.customerType = 'Credit';
                    }

                    await customer.save();
                }
            } catch (ledgerErr) {
                console.error('Ledger/Customer Update Failed:', ledgerErr.message);
            }
        }

        // ✅ Log Audit
        await logAudit({
            storeId,
            staffId: userId,
            action: 'SALE_CREATED',
            details: `Sale created: ${sale.invoiceNumber}. Total: PKR ${total}`,
            metadata: { saleId: sale._id, invoiceNumber: sale.invoiceNumber, total },
            req
        });

        res.status(201).json({
            msg: 'Sale recorded successfully',
            saleId: sale._id,
            invoiceNumber: sale.invoiceNumber,
            sale: sale // Return full object so frontend can read salesmanEmployeeId
        });

    } catch (err) {
        console.error('Sale Error:', err.message);
        res.status(400).json({ msg: err.message });
    }
};

// ✅ Get Sales
export const getSales = async (req, res) => {
    try {
        const { page = 1, limit = 20, search } = req.query;
        const storeId = req.user.storeId;

        const query = { storeId };

        if (search) {
            const searchRegex = new RegExp(search, 'i');
            query.$or = [
                { invoiceNumber: searchRegex },
                { customerName: searchRegex },
                { 'patientDetails.name': searchRegex } // Optional: if you have patient name separately
            ];
        }

        const sales = await Sale.find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await Sale.countDocuments(query);

        res.json({
            sales,
            pagination: { page: +page, limit: +limit, total, pages: Math.ceil(total / limit) }
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get Sale by ID
export const getSaleById = async (req, res) => {
    try {
        const sale = await Sale.findOne({
            _id: req.params.id,
            storeId: req.user.storeId
        });
        if (!sale) return res.status(404).json({ msg: 'Sale not found' });
        res.json(sale);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Daily Report
export const getDailySalesReport = async (req, res) => {
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const sales = await Sale.find({
            storeId: req.user.storeId,
            createdAt: { $gte: startOfDay }
        });

        const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);

        res.json({
            sales,
            summary: { totalRevenue, totalSales: sales.length }
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Cancel Sale (Void) - Restores Stock & Ledger
export const cancelSale = async (req, res) => {
    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) return res.status(404).json({ msg: 'Sale not found' });
        if (sale.storeId.toString() !== req.user.storeId) return res.status(401).json({ msg: 'Not authorized' });

        if (sale.paymentStatus === 'Cancelled') {
            return res.status(400).json({ msg: 'Sale is already cancelled' });
        }

        // Restore Stock
        for (const item of sale.items) {
            const medicine = await Medicine.findById(item.medicineId);
            if (medicine) {
                // Restore Total Stock
                medicine.totalStock += item.quantity; // Ensure total stock is updated

                // Restore Batches
                const batchIndex = medicine.batches.findIndex(b => b.batchNumber === item.batchNumber);
                if (batchIndex > -1) {
                    medicine.batches[batchIndex].quantity += item.quantity;
                } else {
                    // Re-create batch if it was deleted (unlikely but possible)
                    medicine.batches.push({
                        batchNumber: item.batchNumber,
                        quantity: item.quantity,
                        expiry: item.expiry || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                        salePrice: item.salePrice,
                        purchasePrice: item.purchasePrice || 0
                    });
                }

                // Remove from Sales History (Optional: or keep it as "Cancelled")
                // We'll tag it as cancelled or leave it. Usually better to leave it but mark sale cancelled.
                // If we want to strictly reverse stats, we might strip it, but complex.
                // Simplest: Just restore stock.

                await medicine.save();
            }
        }

        // Reverse Ledger if customer involved
        if (sale.customerId) {
            try {
                const customer = await Customer.findById(sale.customerId);
                if (customer) {
                    // Revert stats safely
                    customer.totalPurchases = Math.max(0, (customer.totalPurchases || 0) - sale.total); // Fixed: Use total, not subtotal
                    customer.paidAmount = Math.max(0, (customer.paidAmount || 0) - sale.paidAmount);
                    customer.discount = Math.max(0, (customer.discount || 0) - sale.discountAmount);

                    // Revert Balance
                    const originalBalanceChange = sale.total - sale.paidAmount;
                    customer.outstandingBalance = Math.max(0, (customer.outstandingBalance || 0) - originalBalanceChange);

                    await customer.save();

                    // Add Ledger Entry for Void
                    const ledgerEntry = new CustomerLedger({
                        storeId: req.user.storeId,
                        customerId: sale.customerId,
                        saleId: sale._id,
                        type: 'Return', // Or 'Void'
                        description: `Voided Sale: ${sale.invoiceNumber}`,
                        totalAmount: -sale.total,
                        paidAmount: -sale.paidAmount,
                        balance: -originalBalanceChange,
                        runningBalance: customer.outstandingBalance,
                        createdBy: req.user.id
                    });
                    await ledgerEntry.save();
                }
            } catch (err) {
                console.error('Ledger Reversal Failed:', err);
            }
        }

        // Mark Sale as Cancelled
        sale.paymentStatus = 'Cancelled';
        sale.items.forEach(i => i.condition = 'Cancelled'); // Helper flag if needed
        await sale.save();

        // ✅ Log Audit for VOID
        await logAudit({
            storeId: req.user.storeId,
            staffId: req.user.id,
            action: 'INVOICE_VOIDED',
            details: `Invoice VOIDED: ${sale.invoiceNumber}. Amount PKR ${sale.total} reversed.`,
            metadata: { saleId: sale._id, invoiceNumber: sale.invoiceNumber, total: sale.total },
            req
        });

        res.json({ msg: 'Sale cancelled, stock restored, and ledger reversed.' });
    } catch (err) {
        console.error('Cancel Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Generate PDF
export const generateInvoicePDF = async (req, res) => {
    try {
        const [sale, store] = await Promise.all([
            Sale.findById(req.params.id)
                .populate('storeId')
                .populate('customerId'),
            Store.findById(req.user.storeId)
        ]);

        if (!sale || sale.storeId._id.toString() !== req.user.storeId) {
            return res.status(404).json({ msg: 'Sale not found' });
        }

        const doc = new PDFDocument({ margin: 30, size: 'A4' });
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename=invoice-${sale.invoiceNumber || sale._id}.pdf`);
            res.send(Buffer.concat(chunks));
        });

        // --- Reusable Layout Function ---
        const drawInvoice = (startY, title) => {
            let y = startY;

            // Header Box (Step 1)
            doc.rect(30, y, 535, 65).fill('#f8fafc');

            // Add Logo if exists
            if (store?.receiptSettings?.showLogo && store?.logoUrl) {
                try {
                    const logoPath = path.join(process.cwd(), store.logoUrl);
                    doc.image(logoPath, 40, y + 10, { height: 45 });
                    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(18).text(store?.name || 'SHIFA HUB PHARMACY', 100, y + 10);
                    doc.fontSize(8).font('Helvetica').fillColor('#64748b').text(`${store?.address || 'Main Bazar Timergara'}`, 100, y + 30);
                    doc.text(`Phone: ${store?.phone || '03XX-XXXXXXX'} | DL: ${store?.licenseNumber || 'DL-12345'} | NTN: ${store?.ntn || '1234567-8'}`, 100, y + 42);
                } catch (logoErr) {
                    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(18).text(store?.name || 'SHIFA HUB PHARMACY', 40, y + 10);
                    doc.fontSize(8).font('Helvetica').fillColor('#64748b').text(`${store?.address || 'Main Bazar Timergara'}`, 40, y + 30);
                    doc.text(`Phone: ${store?.phone || '03XX-XXXXXXX'} | Drug License: ${store?.licenseNumber || 'DL-12345'} | NTN: ${store?.ntn || '1234567-8'}`, 40, y + 42);
                }
            } else {
                doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(18).text(store?.name || 'SHIFA HUB PHARMACY', 40, y + 10);
                doc.fontSize(8).font('Helvetica').fillColor('#64748b').text(`${store?.address || 'Main Bazar Timergara'}`, 40, y + 30);
                doc.text(`Phone: ${store?.phone || '03XX-XXXXXXX'} | Drug License: ${store?.licenseNumber || 'DL-12345'} | NTN: ${store?.ntn || '1234567-8'}`, 40, y + 42);
            }

            // Title (Step 2)
            doc.font('Helvetica-Bold').fontSize(12).fillColor('#1e293b').text('*** SALE INVOICE ***', 400, y + 10, { width: 150, align: 'right' });
            doc.fontSize(10).fillColor('#64748b').text(title, 400, y + 25, { width: 150, align: 'right' });
            y += 80;

            // Info Grid (Step 3, 4, 5)
            const col1 = 40;
            const col2 = 220;
            const col3 = 400;

            doc.fontSize(8).fillColor('#94a3b8').font('Helvetica-Bold');
            doc.text('BILL DETAILS', col1, y);
            doc.text('CUSTOMER DETAILS', col2, y);
            doc.text('STAFF DETAILS', col3, y);

            y += 12;
            doc.fontSize(9).fillColor('#1e293b').font('Helvetica');
            // Step 3: Bill Details
            doc.text(`Invoice No: S-${sale.invoiceNumber || sale._id.toString().slice(-6).toUpperCase()}`, col1, y);
            doc.text(`Date: ${new Date(sale.createdAt).toLocaleDateString()}`, col1, y + 12);
            doc.text(`Time: ${new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, col1, y + 24);

            // Step 4: Customer Details
            doc.text(`Customer Name: ${sale.customerName || 'Guest'}`, col2, y);
            doc.text(`Phone: ${sale.customerPhone || '03XX-XXXXXXX'}`, col2, y + 12);
            if (sale.customerId) {
                doc.text(`Customer ID: C-${sale.customerId._id?.toString().slice(-4).toUpperCase() || 'N/A'}`, col2, y + 24);
            } else if (sale.doctorName) {
                doc.font('Helvetica-Bold').text(`Doctor: ${sale.doctorName}`, col2, y + 24);
                doc.font('Helvetica');
            }

            // Step 5: Staff Details
            doc.text(`Served By: ${sale.salesmanName || 'Admin'}`, col3, y);
            doc.text(`Staff ID: ${sale.salesmanEmployeeId || 'OWNER'}`, col3, y + 12);
            if (sale.patientDetails?.age || sale.patientDetails?.gender) {
                const age = sale.patientDetails?.age ? `${sale.patientDetails.age}Y` : '';
                const gender = sale.patientDetails?.gender || '';
                doc.text(`Patient: ${age} ${gender}`, col3, y + 24);
            } else {
                doc.text(`Role: Cashier`, col3, y + 24);
            }

            y += 55;

            // Items Table (Step 6)
            doc.rect(30, y, 535, 20).fill('#1e293b');
            doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
            doc.text('MEDICINE', 40, y + 6);
            doc.text('BATCH', 180, y + 6);
            doc.text('EXPIRY', 250, y + 6);
            doc.text('QTY', 310, y + 6, { width: 30, align: 'center' });
            doc.text('RATE', 350, y + 6, { width: 50, align: 'right' });
            doc.text('DISC', 410, y + 6, { width: 40, align: 'right' });
            doc.text('TOTAL', 460, y + 6, { width: 90, align: 'right' });

            y += 25;
            doc.fillColor('#1e293b').font('Helvetica').fontSize(9);
            sale.items.forEach((item, i) => {
                if (i > 0) doc.moveTo(35, y - 2).lineTo(560, y - 2).strokeColor('#f1f5f9').stroke();

                doc.text(item.name, 40, y, { width: 135 });
                doc.text(item.batchNumber, 180, y);
                doc.text(item.expiry ? new Date(item.expiry).toLocaleDateString('en-GB', { month: '2-digit', year: 'numeric' }) : '-', 250, y);
                doc.text(item.quantity.toString(), 310, y, { width: 30, align: 'center' });
                doc.text(item.salePrice.toLocaleString(), 350, y, { width: 50, align: 'right' });

                // Detailed Tax in DISC column or similar? Let's use the space effectively.
                const taxPerc = `G:${item.gstRate || 0}% A:${item.advanceTaxRate || 0}%`;
                doc.fontSize(7).fillColor('#64748b').text(taxPerc, 410, y, { width: 45, align: 'right' });
                doc.fontSize(9).fillColor('#1e293b');

                doc.text(item.total.toLocaleString(), 460, y, { width: 90, align: 'right' });
                y += 18;
            });

            // Bill Summary (Step 7)
            y += 5;
            doc.moveTo(350, y).lineTo(560, y).strokeColor('#1e293b').stroke();
            y += 10;

            const drawSummaryRow = (label, value, isBold = false) => {
                if (isBold) doc.font('Helvetica-Bold');
                else doc.font('Helvetica');
                doc.text(label, 320, y, { width: 150, align: 'right' });
                doc.text(value, 480, y, { width: 80, align: 'right' });
                y += 15;
            };

            drawSummaryRow('Sub Total:', sale.subtotal.toLocaleString());
            if (sale.discountAmount > 0) {
                const perc = sale.discountPercentage?.toFixed(2) || '0';
                drawSummaryRow(`Discount (${perc}%):`, `-${sale.discountAmount.toLocaleString()}`);
            }
            if (sale.gstAmount > 0) drawSummaryRow('GST Total:', sale.gstAmount.toLocaleString());
            if (sale.advanceTaxAmount > 0) drawSummaryRow('Advance Tax:', sale.advanceTaxAmount.toLocaleString());
            if (sale.saleTaxAmount > 0) drawSummaryRow('Sale Tax:', sale.saleTaxAmount.toLocaleString());
            if (sale.taxAmount > 0 && !sale.gstAmount && !sale.advanceTaxAmount && !sale.saleTaxAmount) {
                drawSummaryRow('Tax Total:', sale.taxAmount.toLocaleString());
            }
            if (sale.taxAmount > 0 && !sale.gstAmount) {
                // If there's tax but no specific GST, show GST (0.00) to keep user happy
                drawSummaryRow('GST (0%):', '0.00');
            }
            drawSummaryRow('Grand Total:', `PKR ${sale.total.toLocaleString()}`, true);

            y += 2;
            drawSummaryRow('Paid Amount:', `${sale.paidAmount.toLocaleString()}`);
            const balance = Math.max(0, sale.total - sale.paidAmount);
            if (balance > 0) {
                doc.fillColor('#ef4444');
                drawSummaryRow('Balance Due:', `PKR ${balance.toLocaleString()}`, true);
                doc.fillColor('#1e293b');
            }

            // Payment Details (Step 8)
            y = startY + 225 + (sale.items.length * 18) + 15; // Reset y relative to items and summary
            // Safety: Ensure payment mode doesn't float too low if summary is long
            // Actually let's use a fixed position relative to the end of summary if possible, or just space it out.

            doc.fontSize(8).fillColor('#64748b').font('Helvetica-Bold').text('PAYMENT MODE:', 40, y);
            doc.fontSize(9).fillColor('#1e293b').font('Helvetica');
            const modes = ['Cash', 'Card', 'Online', 'Udhar'];
            let modeY = y + 12;
            modes.forEach(mode => {
                let isSelected = false;
                if (mode === 'Udhar') {
                    isSelected = sale.paymentStatus === 'Credit';
                } else {
                    isSelected = sale.paymentMethod?.toLowerCase() === mode.toLowerCase() && sale.paymentStatus !== 'Credit';
                }
                doc.text(`[${isSelected ? 'X' : ' '}] ${mode}`, 40, modeY);
                modeY += 12;
            });

            // Notes (Step 9)
            doc.fontSize(8).fillColor('#64748b').font('Helvetica-Bold').text('NOTES:', 200, y - 45);
            doc.fontSize(8).font('Helvetica-Oblique').text(sale.notes || 'Note: Medicines once sold cannot be returned without invoice.', 200, y - 33, { width: 140 });

            // Footer (Step 11)
            y += 10;
            doc.fontSize(8).fillColor('#64748b').text('Thank You for Your Trust', 400, y - 5, { width: 160, align: 'right' });
            doc.font('Helvetica-Bold').text('Powered by ShifaHub', 400, y + 5, { width: 160, align: 'right' });

            return y + 25;
        };

        // Draw Copy 1 (Customer)
        drawInvoice(30, 'CUSTOMER COPY');

        // Perforation Line
        doc.moveTo(30, 410).lineTo(565, 410).dash(5, { space: 5 }).strokeColor('#cbd5e1').stroke();

        // Draw Copy 2 (Store)
        drawInvoice(430, 'STORE RECORD COPY');

        doc.end();
    } catch (err) {
        console.error('Sale PDF Error:', err);
        res.status(500).json({ msg: 'Server error generating professional invoice' });
    }
};

// ✅ Sync Offline Sales
export const syncOfflineSales = async (req, res) => {
    try {
        const { sales: offlineSales } = req.body;
        if (!offlineSales?.length) return res.status(400).json({ msg: 'No sales to sync' });

        const syncedIds = [];
        for (const offlineSale of offlineSales) {
            const { offlineId, items, ...rest } = offlineSale;

            // Skip if already synced
            if (await Sale.findOne({ offlineId })) {
                syncedIds.push(offlineId);
                continue;
            }

            let subtotal = 0;
            const processedItems = [];
            for (const item of items) {
                const medicine = await Medicine.findOne({ _id: item.medicineId, storeId: req.user.storeId });
                if (!medicine || medicine.stock < item.quantity) throw new Error('Stock error');

                medicine.stock -= item.quantity;
                // Add to sales history
                medicine.salesHistory.push({
                    date: new Date(),
                    quantity: item.quantity,
                    salePrice: medicine.salePrice,
                    totalRevenue: medicine.salePrice * item.quantity
                });
                await medicine.save();

                const total = medicine.salePrice * item.quantity;
                subtotal += total;
                processedItems.push({ ...item, total });
            }

            // Calculate discount based on percentage if provided, otherwise use amount
            let discount = 0;
            if (rest.discountPercentage > 0) {
                discount = (subtotal * rest.discountPercentage) / 100;
            } else {
                discount = parseFloat(rest.discountAmount) || 0;
            }

            const total = Math.max(0, subtotal - discount);
            const changeDue = Math.max(0, rest.paidAmount - total);

            const sale = new Sale({
                ...rest,
                storeId: req.user.storeId,
                items: processedItems,
                subtotal,
                discountAmount: discount,
                discountPercentage: rest.discountPercentage || 0,
                total,
                changeDue,
                isSynced: true,
                offlineId,
                createdBy: req.user.id
            });

            sale.invoiceNumber = `INV-${sale._id.toString().slice(-8).toUpperCase()}`;
            await sale.save();

            // Calculate actual paid and remaining due outside the if block
            const actualPaid = Math.min(total, rest.paidAmount || 0);
            const remainingDue = Math.max(0, total - actualPaid);

            // Update Customer stats if customerId exists
            if (rest.customerId) {
                try {
                    const historyEntries = processedItems.map(item => ({
                        name: item.name,
                        quantity: item.quantity,
                        date: new Date(),
                        price: item.salePrice,
                        invoiceNumber: sale.invoiceNumber
                    }));

                    await Customer.findByIdAndUpdate(rest.customerId, {
                        $inc: {
                            totalPurchases: subtotal,
                            paidAmount: actualPaid,
                            outstandingBalance: remainingDue,
                            discount: discount
                        },
                        $set: { lastPurchaseDate: new Date() },
                        $push: { medicineHistory: { $each: historyEntries } }
                    });
                } catch (custErr) {
                    console.error('Failed to update customer stats in sync:', custErr.message);
                }
            } else if (remainingDue > 0) {
                // If no customer ID but there's remaining due, create a credit customer
                try {
                    const newCustomer = new Customer({
                        storeId: req.user.storeId,
                        name: rest.customerName || 'Credit Customer',
                        phone: rest.customerPhone || '',
                        email: rest.customerEmail || '',
                        totalPurchases: subtotal,
                        outstandingBalance: remainingDue,
                        paidAmount: actualPaid,
                        discount: discount,
                        customerType: 'Credit',
                        lastPurchaseDate: new Date()
                    });
                    await newCustomer.save();

                    // Update the sale with the new customer ID
                    sale.customerId = newCustomer._id;
                    await sale.save();
                } catch (custErr) {
                    console.error('Failed to create credit customer in sync:', custErr.message);
                }
            }

            syncedIds.push(offlineId);
        }

        res.json({ msg: 'Synced', syncedCount: syncedIds.length });
    } catch (err) {
        console.error('Sync Error:', err.message);
        res.status(500).json({ msg: 'Sync failed' });
    }
};

// ✅ Return Sale (Partial/Full)
export const returnSale = async (req, res) => {
    const { id } = req.params;
    const { items, reason } = req.body;
    const { storeId } = req.user;

    try {
        const sale = await Sale.findOne({ _id: id, storeId });
        if (!sale) throw new Error('Sale not found');

        let refundTotal = 0;
        const processedReturns = [];

        for (const returnItem of items) {
            // Validate return quantity
            const originalItem = sale.items.find(i =>
                i.medicineId.equals(returnItem.medicineId) &&
                i.batchNumber === returnItem.batchNumber
            );

            if (!originalItem) throw new Error(`Item not found in sale: ${returnItem.name}`);

            // Check if already returned
            const previouslyReturned = sale.returns?.reduce((acc, r) => {
                const rItem = r.items.find(i => i.medicineId.equals(returnItem.medicineId) && i.batchNumber === returnItem.batchNumber);
                return acc + (rItem?.quantity || 0);
            }, 0) || 0;

            if (returnItem.quantity + previouslyReturned > originalItem.quantity) {
                throw new Error(`Cannot return ${returnItem.quantity}. Max returnable: ${originalItem.quantity - previouslyReturned}`);
            }

            // Restore Stock to specific batch
            const medicine = await Medicine.findOne({ _id: returnItem.medicineId, storeId });
            if (medicine) {
                const batchIndex = medicine.batches.findIndex(b => b.batchNumber === returnItem.batchNumber);
                if (batchIndex > -1) {
                    medicine.batches[batchIndex].quantity += returnItem.quantity;
                } else {
                    medicine.batches.push({
                        batchNumber: returnItem.batchNumber,
                        quantity: returnItem.quantity,
                        expiry: originalItem.expiry || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                        salePrice: originalItem.salePrice,
                        purchasePrice: originalItem.purchasePrice || 0
                    });
                }

                await medicine.save();
            }

            processedReturns.push({
                medicineId: returnItem.medicineId,
                name: originalItem.name,
                batchNumber: returnItem.batchNumber,
                quantity: returnItem.quantity,
                refundAmount: originalItem.salePrice * returnItem.quantity
            });

            refundTotal += (originalItem.salePrice * returnItem.quantity);
        }

        // Calculate effective unit price after discount
        const globalDiscountRate = sale.discountPercentage / 100;
        const discountAllocated = sale.discountAmount > 0
            ? (sale.discountAmount / sale.subtotal)
            : 0;

        const effectiveRate = globalDiscountRate > 0 ? globalDiscountRate : discountAllocated;

        const adjustedRefund = processedReturns.reduce((sum, item) => {
            const gross = item.refundAmount;
            const net = gross - (gross * effectiveRate);
            return sum + net;
        }, 0);

        sale.returns = sale.returns || [];
        sale.returns.push({
            date: new Date(),
            items: processedReturns,
            totalRefund: adjustedRefund,
            reason
        });

        sale.refundedAmount = (sale.refundedAmount || 0) + adjustedRefund;

        // Update Status
        if (sale.refundedAmount >= sale.total) {
            sale.paymentStatus = 'Refunded';
        } else {
            sale.paymentStatus = 'Partially Returned';
        }

        await sale.save();

        // --- Ledger Integration (Returns) ---
        if (sale.customerId) {
            try {
                const customer = await Customer.findById(sale.customerId);
                if (customer) {
                    // Reduce outstanding balance by refund amount
                    // If refund > balance, it effectively becomes a credit (not handled here specifically yet)
                    const ledgerEntry = new CustomerLedger({
                        storeId,
                        customerId: sale.customerId,
                        saleId: sale._id,
                        type: 'Return',
                        description: `Return: ${sale.invoiceNumber} (${reason})`,
                        totalAmount: -adjustedRefund,
                        balance: -adjustedRefund,
                        runningBalance: (customer.outstandingBalance || 0) - adjustedRefund,
                        createdBy: req.user.id
                    });
                    await ledgerEntry.save();

                    customer.outstandingBalance = Math.max(0, (customer.outstandingBalance || 0) - adjustedRefund);
                    await customer.save();
                }
            } catch (ledgerErr) {
                console.error('Return Ledger Failed:', ledgerErr.message);
            }
        }

        res.json({ msg: 'Return processed', refundAmount: adjustedRefund, sale });

    } catch (err) {
        console.error('Return Error:', err.message);
        res.status(400).json({ msg: err.message });
    }
};

// ✅ Delete Sale (Cancel/Void) - Restores Stock
export const deleteSale = async (req, res) => {
    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) return res.status(404).json({ msg: 'Sale not found' });
        if (sale.storeId.toString() !== req.user.storeId) return res.status(401).json({ msg: 'Not authorized' });

        // Restore Stock
        for (const item of sale.items) {
            const medicine = await Medicine.findById(item.medicineId);
            if (medicine) {
                // Restore Batches
                const batchIndex = medicine.batches.findIndex(b => b.batchNumber === item.batchNumber);
                if (batchIndex > -1) {
                    medicine.batches[batchIndex].quantity += item.quantity;
                } else {
                    // Re-create batch
                    medicine.batches.push({
                        batchNumber: item.batchNumber,
                        quantity: item.quantity,
                        expiry: item.expiry || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                        salePrice: item.salePrice,
                        purchasePrice: item.purchasePrice || 0
                    });
                }

                await medicine.save();
            }
        }

        // Delete the sale
        await Sale.findByIdAndDelete(req.params.id);

        res.json({ msg: 'Sale cancelled and deleted' });
    } catch (err) {
        console.error('Delete Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
