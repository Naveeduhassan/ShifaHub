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
                const basePurchasePrice = batch.purchasePrice / (totalBaseFactor || 1);

                const lineTotal = take * baseUnitPrice;

                subtotal += lineTotal;

                finalSaleItems.push({
                    medicineId: medicine._id,
                    name: medicine.name,
                    batchNumber: batch.batchNumber,
                    salePrice: baseUnitPrice, // Store Unit Price (per tablet)
                    purchasePrice: basePurchasePrice,
                    quantity: take, // Storing Base Quantity (Tablets)
                    unit: 'tablet', // Normalized to tablet for record keeping
                    originalUnit: unit, // Track what they asked for
                    total: lineTotal,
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
            if (medicine.totalStock <= medicine.minStock) {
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

        const total = Math.max(0, subtotal - discount);
        const changeDue = Math.max(0, paidAmount - total);

        // Fetch user to get employeeId
        const user = await User.findById(userId);

        // Professional Snapshot: "Name (ID)" or "Name (Role)"
        let salesmanEmployeeId = user?.name || 'Unknown';
        if (user?.employeeId) {
            salesmanEmployeeId += ` (${user.employeeId})`;
        } else if (user?.role) {
            salesmanEmployeeId += ` (${user.role.toUpperCase()})`;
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
            salesmanEmployeeId, // ✅ Store employeeId
            invoiceNumber: `INV-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
            doctorName,
            patientDetails,
            notes,
            taxAmount,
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
            Sale.findById(req.params.id),
            Store.findById(req.user.storeId)
        ]);

        if (!sale || sale.storeId.toString() !== req.user.storeId) {
            return res.status(404).json({ msg: 'Sale not found' });
        }

        const doc = new PDFDocument({ margin: 40, size: 'A4' });
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename=invoice-${sale._id}.pdf`);
            res.send(Buffer.concat(chunks));
        });

        // --- HEADER ---
        doc.fontSize(24).font('Helvetica-Bold').text(store?.name || 'Medical Store', { align: 'center' });
        doc.fontSize(10).font('Helvetica').text(store?.address || 'Address Not Available', { align: 'center' });
        doc.text(`Phone: ${store?.phone || ''}`, { align: 'center' });
        doc.moveDown(0.5);

        doc.moveTo(40, doc.y).lineTo(550, doc.y).strokeColor('#e2e8f0').stroke();
        doc.moveDown(1);

        // --- TITLE ---
        if (sale.paymentStatus === 'Cancelled') {
            doc.fontSize(18).font('Helvetica-Bold').fillColor('#ef4444').text('CANCELLED INVOICE', { align: 'center' });
        } else {
            doc.fontSize(18).font('Helvetica-Bold').fillColor('#0f172a').text('INVOICE', { align: 'center' });
        }

        doc.fillColor('#000000');
        doc.moveDown(1);

        // --- INFO COLUMNS (Left: Customer, Right: Invoice) ---
        const yStart = doc.y;

        // Left Column: Customer
        doc.fontSize(10).font('Helvetica-Bold').text('Bill To:', 40, yStart);
        doc.font('Helvetica').text(sale.customerName || 'Guest', 40, yStart + 15);
        if (sale.customerPhone) doc.text(`Phone: ${sale.customerPhone}`, 40, yStart + 28);
        if (sale.customerEmail) doc.text(`Email: ${sale.customerEmail}`, 40, yStart + 41);

        // Professional Context (Doctor/Patient) - Grouped with Customer
        let profY = yStart + 60;
        if (sale.doctorName || sale.patientDetails?.age || sale.paymentReference) {
            doc.font('Helvetica-Bold').text('Professional Details:', 40, profY);
            doc.font('Helvetica');
            profY += 15;
            if (sale.doctorName) { doc.text(`Prescribed By: ${sale.doctorName}`, 40, profY); profY += 13; }
            if (sale.patientDetails?.age || sale.patientDetails?.gender) {
                doc.text(`Patient: ${sale.patientDetails.age || 'N/A'} yrs / ${sale.patientDetails.gender || 'N/A'}`, 40, profY);
                profY += 13;
            }
            if (sale.paymentReference) { doc.text(`Ref: ${sale.paymentReference}`, 40, profY); }
        }

        // Right Column: Invoice Details
        const rightColX = 350;
        doc.font('Helvetica-Bold').text('Invoice Details:', rightColX, yStart);

        doc.font('Helvetica').text('Invoice #:', rightColX, yStart + 15);
        const invoiceNum = sale.invoiceNumber || `INV-${sale._id.toString().slice(-8).toUpperCase()}`;
        doc.text(invoiceNum, rightColX + 70, yStart + 15);

        doc.text('Date:', rightColX, yStart + 28);
        doc.text(new Date(sale.createdAt).toLocaleDateString(), rightColX + 70, yStart + 28);

        doc.text('Time:', rightColX, yStart + 41);
        doc.text(new Date(sale.createdAt).toLocaleTimeString(), rightColX + 70, yStart + 41);

        // --- Sold By (Enhanced) ---
        doc.font('Helvetica-Bold').fillColor('#1e293b').text('Sold By:', rightColX, yStart + 54);
        const soldBy = sale.salesmanEmployeeId || 'OWNER';
        doc.font('Helvetica').text(soldBy, rightColX + 70, yStart + 54);
        doc.fillColor('#000000');

        doc.moveDown(5); // Ensure space after header section

        // --- ITEMS TABLE ---
        // Dynamically calculate start Y based on left column content if it's long
        const tableTop = Math.max(doc.y + 20, profY + 30, 250);

        // Table Header
        doc.rect(40, tableTop, 515, 25).fill('#f1f5f9');
        doc.fill('#0f172a').font('Helvetica-Bold').fontSize(9);
        doc.text('Item Description', 50, tableTop + 8);
        doc.text('Batch', 250, tableTop + 8);
        doc.text('Qty', 320, tableTop + 8, { width: 50, align: 'center' });
        doc.text('Price', 380, tableTop + 8, { width: 70, align: 'right' });
        doc.text('Total', 470, tableTop + 8, { width: 70, align: 'right' });

        let y = tableTop + 35;
        doc.font('Helvetica').fontSize(9);

        sale.items.forEach((item, i) => {
            // Alternating row color
            if (i % 2 !== 0) {
                doc.rect(40, y - 5, 515, 20).fill('#f8fafc');
                doc.fill('#000000');
            }

            doc.text(item.name, 50, y, { width: 190 });
            doc.text(item.batchNumber || '-', 250, y);
            doc.text((item.quantity || 0).toString(), 320, y, { width: 50, align: 'center' });
            doc.text((item.salePrice || 0).toFixed(2), 380, y, { width: 70, align: 'right' });
            doc.text((item.total || 0).toFixed(2), 470, y, { width: 70, align: 'right' });
            y += 20;
        });

        // --- FOOTER TOTALS ---
        y += 10;
        doc.moveTo(40, y).lineTo(555, y).strokeColor('#e2e8f0').stroke();
        y += 15;

        // Subtotal
        doc.font('Helvetica').text('Subtotal:', 350, y, { width: 100, align: 'right' });
        doc.text((sale.subtotal || 0).toFixed(2), 470, y, { width: 70, align: 'right' });
        y += 15;

        // Discount
        if (sale.discountAmount > 0) {
            doc.fillColor('#ef4444');
            const discLabel = sale.discountPercentage > 0
                ? `Discount (${sale.discountPercentage}%):`
                : 'Discount:';
            doc.text(discLabel, 350, y, { width: 100, align: 'right' });
            doc.text(`-${(sale.discountAmount || 0).toFixed(2)}`, 470, y, { width: 70, align: 'right' });
            doc.fillColor('#000000');
            y += 15;
        }

        // Tax
        if (sale.taxAmount > 0) {
            doc.text('Tax:', 350, y, { width: 100, align: 'right' });
            doc.text((sale.taxAmount || 0).toFixed(2), 470, y, { width: 70, align: 'right' });
            y += 15;
        }

        // Net Total (Big Box)
        y += 5;
        doc.rect(340, y, 215, 30).fill('#f8fafc');
        doc.fill('#0f172a');
        doc.font('Helvetica-Bold').fontSize(12);
        doc.text('Net Total:', 355, y + 8, { width: 100, align: 'right' });
        doc.text((sale.total || 0).toFixed(2), 470, y + 8, { width: 70, align: 'right' });
        doc.font('Helvetica').fontSize(10);
        y += 40;

        // Paid & Change
        doc.text('Paid:', 350, y, { width: 100, align: 'right' });
        doc.text((sale.paidAmount || 0).toFixed(2), 470, y, { width: 70, align: 'right' });
        y += 15;

        if (sale.changeDue > 0) {
            doc.text('Change Due:', 350, y, { width: 100, align: 'right' });
            doc.text((sale.changeDue || 0).toFixed(2), 470, y, { width: 70, align: 'right' });
        }

        // Returns Section in PDF (if any)
        if (sale.returns && sale.returns.length > 0) {
            y += 30;
            doc.font('Helvetica-Bold').fillColor('#ef4444').text('Refunds / Returns', 40, y);
            doc.fillColor('#000000').font('Helvetica').fontSize(9);
            y += 15;

            // Header
            doc.text('Date', 40, y);
            doc.text('Item', 120, y);
            doc.text('Reason', 250, y);
            doc.text('Amount', 450, y, { align: 'right' });
            doc.moveTo(40, y + 12).lineTo(550, y + 12).stroke();
            y += 15;

            let totalRefunded = 0;
            sale.returns.forEach(ret => {
                ret.items.forEach(item => {
                    doc.text(new Date(ret.date).toLocaleDateString(), 40, y);
                    doc.text(item.name, 120, y, { width: 120 });
                    doc.text(ret.reason, 250, y, { width: 150 });
                    doc.text(item.refundAmount.toFixed(2), 450, y, { align: 'right' });
                    y += 15;
                });
                totalRefunded += ret.totalRefund;
            });
            y += 5;
            doc.font('Helvetica-Bold').text(`Total Refunded: ${totalRefunded.toFixed(2)}`, 40, y, { align: 'right', width: 440 });
        }

        // --- NOTES & FOOTER ---
        if (sale.notes) {
            y += 30;
            doc.font('Helvetica-Oblique').fontSize(9).text(`Notes: ${sale.notes}`, 40, y);
        }

        doc.fontSize(10).font('Helvetica');
        doc.text('Thank you for your business!', 40, 750, { align: 'center', width: 515 });

        // Cancelled Stamp (Overlay)
        if (sale.paymentStatus === 'Cancelled') {
            doc.save();
            doc.globalAlpha(0.3);
            doc.fontSize(50).fillColor('red');
            doc.rotate(-45, { origin: [300, 400] });
            doc.text('CANCELLED', 150, 400, { align: 'center' });
            doc.restore();
        }

        doc.end();
    } catch (err) {
        console.error('PDF Error:', err.message);
        res.status(500).json({ msg: 'PDF generation failed' });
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
