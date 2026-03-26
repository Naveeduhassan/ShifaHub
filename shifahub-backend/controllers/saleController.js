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

// ✅ Create Sale (FIFO Batch Management) - OPTIMIZED
export const createSale = async (req, res) => {
    const { customerName, customerEmail, customerPhone, customerId, items, paidAmount, paymentMethod = 'cash', discountAmount = 0, discountPercentage = 0, paymentStatus = 'Paid', doctorName, patientDetails, notes, taxAmount = 0, paymentReference } = req.body;
    const { storeId, id: userId } = req.user;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const store = await Store.findById(storeId).session(session);
        const isRtl = store?.language === 'ur';

        if (!items?.length) throw new Error('Items required');
        if (paidAmount === undefined || paidAmount < 0) throw new Error('Valid paid amount required');

        // Fetch all medicines in one go to reduce DB roundtrips
        const medicineIds = items.map(item => item.medicineId);
        const medicines = await Medicine.find({ _id: { $in: medicineIds }, storeId }).session(session);
        const medicineMap = new Map(medicines.map(m => [m._id.toString(), m]));

        let subtotal = 0;
        let totalGstAmount = 0;
        let totalAdvanceTaxAmount = 0;
        let totalSaleTaxAmount = 0;
        const finalSaleItems = [];

        // Process each requested item
        for (const reqItem of items) {
            const medicine = medicineMap.get(reqItem.medicineId);
            if (!medicine) throw new Error(`Medicine not found (ID: ${reqItem.medicineId})`);

            // Flexible Unit Conversion
            const { unit = 'tablet' } = reqItem;
            const { perBox = 1, perStrip = 1 } = medicine.packing || {};
            const totalBaseFactor = perBox * perStrip;

            let qtyNeededInBase = reqItem.unit === 'box' || reqItem.unit === medicine.packing?.unit?.toLowerCase()
                ? reqItem.quantity * totalBaseFactor
                : (reqItem.unit === 'strip' || reqItem.unit === medicine.packing?.subUnit?.toLowerCase()
                    ? reqItem.quantity * perStrip
                    : reqItem.quantity);

            if (medicine.totalStock < qtyNeededInBase) {
                throw new Error(`Insufficient stock for ${medicine.name}.`);
            }

            // FIFO Logic: Sort batches by expiry date
            const activeBatches = medicine.batches
                .filter(b => b.quantity > 0)
                .sort((a, b) => new Date(a.expiry) - new Date(b.expiry));

            let remainingQtyToFill = qtyNeededInBase;

            for (const batch of activeBatches) {
                if (remainingQtyToFill <= 0) break;

                const take = Math.min(batch.quantity, remainingQtyToFill);
                const batchRef = medicine.batches.id(batch._id);
                if (batchRef) batchRef.quantity -= take;
                remainingQtyToFill -= take;

                const baseUnitPrice = batch.salePrice / (totalBaseFactor || 1);
                let basePurchasePrice = batch.purchasePrice / (totalBaseFactor || 1);

                if (store?.financialSettings?.profitCalculationMethod === 'Average' && medicine.averagePurchasePrice > 0) {
                    basePurchasePrice = medicine.averagePurchasePrice;
                }

                const lineGrossTotal = take * baseUnitPrice;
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
                    salePrice: baseUnitPrice,
                    purchasePrice: basePurchasePrice,
                    quantity: take,
                    unit: 'tablet',
                    originalUnit: unit,
                    taxRate: (gstRate + advanceTaxRate + saleTaxRate),
                    taxAmount: lineTaxTotal,
                    gstRate, advanceTaxRate, saleTaxRate,
                    gstAmount: gstAmt, advanceTaxAmount: advTaxAmt, saleTaxAmount: sTaxAmt,
                    total: lineGrossTotal,
                    expiry: batch.expiry
                });
            }

            // Update sales history & totalStock handled by pre-save hooks usually, 
            // but we must ensure totalStock reflects our changes for subsequent items if any
            medicine.salesHistory.push({
                date: new Date(),
                quantity: reqItem.quantity,
                salePrice: medicine.currentSalePrice || 0,
                totalRevenue: reqItem.quantity * (medicine.currentSalePrice || 0)
            });

            await medicine.save({ session });

            // Notification: Don't await strictly to speed up response (or add to a list to process later)
            if (medicine.totalStock <= medicine.minStock && store?.notificationSettings?.lowStockAlerts !== false) {
                createNotification({
                    storeId, recipientId: store?.ownerId,
                    type: 'low-stock',
                    title: isRtl ? 'اسٹاک کم ہے' : 'Low Stock Alert',
                    message: `${medicine.name} is running low.`,
                    actionUrl: '/dashboard/medicines',
                    severity: 'warning'
                }).catch(() => { });
            }
        }

        // Logic continue for finances
        let discount = 0;
        if (discountPercentage > 0) {
            discount = (subtotal * discountPercentage) / 100;
        } else {
            discount = parseFloat(discountAmount) || 0;
        }

        const totalTax = totalGstAmount + totalAdvanceTaxAmount + totalSaleTaxAmount;
        const total = Math.round(Math.max(0, subtotal + totalTax - discount));
        const changeDue = Math.max(0, Math.round(paidAmount) - total);

        // ✅ Pro Feature: Credit Limit Check
        if (customerId && (paymentStatus === 'Credit' || paidAmount < total)) {
            const customer = await Customer.findById(customerId).session(session);
            const effectiveLimit = (customer && customer.creditLimit > 0) ? customer.creditLimit : (store?.financialSettings?.creditSaleLimit || 0);

            if (effectiveLimit > 0) {
                const newDebt = total - paidAmount;
                const projectedBalance = (customer?.outstandingBalance || 0) + newDebt;

                if (projectedBalance > effectiveLimit && !req.body.forceCreditOverride) {
                    throw new Error(`LimitExceededError: Credit Limit is ${effectiveLimit}. Projected Balance: ${projectedBalance}. Manager override required.`);
                }
            }
        }

        // Fetch user to get employeeId
        const user = await User.findById(userId).session(session);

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

        await sale.save({ session });

        // --- Ledger & Customer Integration ---
        const { autoCreateCustomer } = req.body;
        let effectiveCustomerId = customerId;

        // Auto-Link or Auto-Create Customer
        if (!effectiveCustomerId && customerPhone && customerName && (customerName !== 'Guest')) {
            try {
                let customer = await Customer.findOne({
                    storeId,
                    $or: [
                        { phone: customerPhone },
                        ...(customerEmail ? [{ email: customerEmail }] : [])
                    ]
                }).session(session);

                if (customer) {
                    effectiveCustomerId = customer._id;
                } else if (autoCreateCustomer !== false) {
                    customer = new Customer({
                        storeId,
                        name: customerName,
                        phone: customerPhone,
                        email: customerEmail,
                        customerType: (total > paidAmount) ? 'Credit' : 'Regular'
                    });
                    await customer.save({ session });
                    effectiveCustomerId = customer._id;
                }

                if (effectiveCustomerId) {
                    sale.customerId = effectiveCustomerId;
                    await sale.save({ session });
                }
            } catch (custErr) {
                console.error('Auto-Customer Failed:', custErr.message);
            }
        }

        if (effectiveCustomerId) {
            try {
                const customer = await Customer.findById(effectiveCustomerId).session(session);
                if (customer) {
                    const balanceChange = total - paidAmount;
                    const ledgerDescription = balanceChange > 0 ? `Sale (Credit): ${sale.invoiceNumber}` : `Sale (Paid): ${sale.invoiceNumber}`;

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
                    await ledgerEntry.save({ session });

                    customer.outstandingBalance = (customer.outstandingBalance || 0) + balanceChange;
                    customer.totalPurchases += total;
                    customer.paidAmount += Math.min(total, paidAmount);
                    customer.discount = (customer.discount || 0) + (discount || 0);
                    customer.lastPurchaseDate = new Date();

                    sale.items.forEach(item => {
                        customer.medicineHistory.push({
                            name: item.name, quantity: item.quantity,
                            price: item.salePrice, date: new Date(),
                            invoiceNumber: sale.invoiceNumber
                        });
                    });

                    if (customer.outstandingBalance > 0 && customer.customerType === 'Regular') {
                        customer.customerType = 'Credit';
                    }

                    await customer.save({ session });
                }
            } catch (ledgerErr) {
                console.error('Ledger Update Failed:', ledgerErr.message);
            }
        }

        await session.commitTransaction();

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
            sale: sale
        });

    } catch (err) {
        await session.abortTransaction();
        console.error('Sale Error:', err.message);
        res.status(400).json({ msg: err.message });
    } finally {
        session.endSession();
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

        console.log(`PDF Request - SaleID: ${req.params.id}, UserStore: ${req.user.storeId}`);
        if (sale) {
            console.log(`Sale Found: ${sale._id}, SaleStore: ${sale.storeId._id}`);
        } else {
            console.log('Sale NOT found in DB');
        }

        if (!sale || sale.storeId._id.toString() !== req.user.storeId) {
            console.log('404 Triggered: Sale null or store mismatch');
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

            // Header (Modern Minimalist)
            doc.fillColor('#000000').font('Helvetica-Bold').fontSize(22).text('SHIFAHUB', 40, y + 10);
            doc.fontSize(9).font('Helvetica-Bold').text(title.toUpperCase(), 40, y + 35);
            
            doc.font('Helvetica').fillColor('#4a5568').fontSize(8);
            doc.text(store?.name?.toUpperCase() || '', 40, y + 50);
            doc.text(`${store?.address || ''}`, 40, y + 60, { width: 250 });
            doc.text(`TEL: ${store?.phone || ''} | DL: ${store?.licenseNumber || ''}`, 40, y + 70);

            // Title Tag (Right Side)
            doc.fillColor('#000000').font('Helvetica-Bold').fontSize(14).text('SALE INVOICE', 400, y + 10, { width: 150, align: 'right' });
            doc.fontSize(9).fillColor('#4a5568').text(`INV-NO: ${sale.invoiceNumber || sale._id.toString().slice(-6).toUpperCase()}`, 400, y + 30, { width: 150, align: 'right' });
            doc.text(`DATE: ${new Date(sale.createdAt).toLocaleDateString('en-GB')}`, 400, y + 42, { width: 150, align: 'right' });

            // Header Line
            doc.moveTo(30, y + 85).lineTo(565, y + 85).lineWidth(0.5).stroke('#000000');
            y += 100;

            // Info Grid
            const col1 = 40;
            const col2 = 220;
            const col3 = 400;

            doc.fontSize(8).fillColor('#000000').font('Helvetica-Bold');
            doc.text('BILL TO', col1, y);
            doc.text('PATIENT / DOCTOR', col2, y);
            doc.text('STAFF', col3, y);

            y += 12;
            doc.fontSize(9).fillColor('#4a5568').font('Helvetica');
            
            // Customer
            doc.text(sale.customerName?.toUpperCase() || 'GUEST', col1, y);
            doc.text(sale.customerPhone || '', col1, y + 12);

            // Patient/Doctor
            if (sale.doctorName) {
                doc.text(`DR: ${sale.doctorName.toUpperCase()}`, col2, y);
            }
            if (sale.patientDetails?.age || sale.patientDetails?.gender) {
                const age = sale.patientDetails?.age ? `${sale.patientDetails.age}Y` : '';
                const gender = sale.patientDetails?.gender || '';
                doc.text(`PT: ${age} ${gender}`, col2, y + 12);
            }

            // Staff
            doc.text(sale.salesmanName?.toUpperCase() || 'ADMIN', col3, y);
            doc.text(`ID: ${sale.salesmanEmployeeId || 'OWNER'}`, col3, y + 12);

            y += 45;

            // Items Table Header
            doc.rect(30, y, 535, 20).fill('#f8fafc');
            doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8);
            doc.text('MEDICINE DESCRIPTION', 40, y + 6);
            doc.text('BATCH', 180, y + 6);
            doc.text('EXPIRY', 250, y + 6);
            doc.text('QTY', 310, y + 6, { width: 30, align: 'center' });
            doc.text('RATE', 350, y + 6, { width: 50, align: 'right' });
            doc.text('TAX', 410, y + 6, { width: 40, align: 'right' });
            doc.text('TOTAL', 460, y + 6, { width: 90, align: 'right' });

            doc.moveTo(30, y + 20).lineTo(565, y + 20).lineWidth(0.5).stroke('#000000');
            
            y += 28;
            doc.fillColor('#4a5568').font('Helvetica').fontSize(9);
            sale.items.forEach((item, i) => {
                if (y > 750) { doc.addPage(); y = 50; }
                
                doc.fillColor('#000000').text(item.name.toUpperCase(), 40, y, { width: 135 });
                doc.fillColor('#4a5568');
                doc.text(item.batchNumber, 180, y);
                doc.text(item.expiry ? new Date(item.expiry).toLocaleDateString('en-GB', { month: '2-digit', year: 'numeric' }) : '-', 250, y);
                doc.text(item.quantity.toString(), 310, y, { width: 30, align: 'center' });
                doc.text(item.salePrice.toLocaleString(), 350, y, { width: 50, align: 'right' });

                const totalTax = (item.gstAmount || 0) + (item.advanceTaxAmount || 0);
                doc.text(totalTax.toLocaleString(), 410, y, { width: 40, align: 'right' });

                doc.fillColor('#000000').font('Helvetica-Bold').text(item.total.toLocaleString(), 460, y, { width: 90, align: 'right' });
                
                doc.moveTo(30, y + 15).lineTo(565, y + 15).lineWidth(0.1).stroke('#e2e8f0');
                doc.font('Helvetica');
                y += 22;
            });

            // Bill Summary
            y += 10;
            if (y > 650) { doc.addPage(); y = 50; }

            const drawSummaryRow = (label, value, isBold = false) => {
                doc.fillColor(isBold ? '#000000' : '#4a5568');
                if (isBold) doc.font('Helvetica-Bold'); else doc.font('Helvetica');
                doc.text(label, 320, y, { width: 150, align: 'right' });
                doc.text(value, 480, y, { width: 80, align: 'right' });
                y += 16;
            };

            drawSummaryRow('SUBTOTAL', sale.subtotal.toLocaleString());
            if (sale.discountAmount > 0) drawSummaryRow('DISCOUNT', `-${sale.discountAmount.toLocaleString()}`);
            if (sale.taxAmount > 0) drawSummaryRow('TOTAL TAX', sale.taxAmount.toLocaleString());
            
            doc.moveTo(350, y).lineTo(565, y).lineWidth(0.5).stroke('#000000');
            y += 8;
            drawSummaryRow('GRAND TOTAL', `PKR ${sale.total.toLocaleString()}`, true);

            y += 4;
            drawSummaryRow('PAID AMOUNT', `${sale.paidAmount.toLocaleString()}`);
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
            doc.font('Helvetica-Bold').text('Powered by ShifaHub', 400, y + 4, { width: 160, align: 'right' });
            doc.fillColor('#cbd5e1').fontSize(6).font('Helvetica').text('SOFTWARE BY : NH TECHLABS', 400, y + 14, { width: 160, align: 'right' });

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

// ✅ Get Today's Sales Stats (Count & Total)
export const getTodayStats = async (req, res) => {
    const { storeId } = req.user;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    try {
        const stats = await Sale.aggregate([
            {
                $match: {
                    storeId: new mongoose.Types.ObjectId(storeId),
                    createdAt: { $gte: startOfToday, $lte: endOfToday }
                }
            },
            {
                $group: {
                    _id: null,
                    count: { $sum: 1 },
                    totalRevenue: { $sum: "$total" }
                }
            }
        ]);

        res.json(stats[0] || { count: 0, totalRevenue: 0 });
    } catch (err) {
        console.error('Today Stats Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};
