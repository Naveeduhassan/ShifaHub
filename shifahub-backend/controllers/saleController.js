// controllers/saleController.js
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import Notification from '../models/Notification.js';
import { createNotification } from '../services/notificationService.js';
import Customer from '../models/Customer.js';
import CustomerLedger from '../models/CustomerLedger.js';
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

        res.status(201).json({ msg: 'Sale processed', sale, saleId: sale._id, invoiceNumber: sale.invoiceNumber, total: sale.total });

    } catch (err) {
        console.error('Sale Error:', err.message);
        res.status(400).json({ msg: err.message });
    }
};

// ✅ Get Sales
export const getSales = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const storeId = req.user.storeId;

        const sales = await Sale.find({ storeId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const total = await Sale.countDocuments({ storeId });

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

        const doc = new PDFDocument({ margin: 50 });
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename=invoice-${sale._id}.pdf`);
            res.send(Buffer.concat(chunks));
        });

        // Header
        doc.fontSize(20).text('ShifaHub', { align: 'center' });
        doc.fontSize(12).text(store?.name || 'Medical Store', { align: 'center' });
        doc.text(`Phone: ${store?.phone || ''}`, { align: 'center' });
        doc.moveDown(1);

        // Invoice Info
        const invoiceNumber = sale.invoiceNumber || `INV-${sale._id.toString().slice(-8).toUpperCase()}`;
        doc.fontSize(16).text('INVOICE', { align: 'center' });
        doc.fontSize(10).text(`Invoice: ${invoiceNumber}`, { align: 'right' });
        doc.text(`Date: ${new Date(sale.createdAt).toLocaleDateString()}`, { align: 'right' });
        doc.moveDown(1);

        // Customer
        // Customer & Professional Details
        doc.text(`Customer: ${sale.customerName || 'Guest'}`);
        if (sale.customerPhone) doc.text(`Phone: ${sale.customerPhone}`);

        if (sale.doctorName || sale.patientDetails?.age || sale.paymentReference) {
            doc.moveDown(0.5);
            doc.font('Helvetica-Bold').text('Professional Details:');
            doc.font('Helvetica');
            if (sale.doctorName) doc.text(`Prescribed By: ${sale.doctorName}`);
            if (sale.patientDetails?.age || sale.patientDetails?.gender) {
                doc.text(`Patient: ${sale.patientDetails.age || 'N/A'} yrs / ${sale.patientDetails.gender || 'N/A'}`);
            }
            if (sale.paymentReference) doc.text(`Ref: ${sale.paymentReference}`);
        }
        doc.moveDown(1);

        // Table
        const yStart = doc.y;
        doc.fontSize(10).text('Item', 50, yStart);
        doc.text('Batch', 200, yStart);
        doc.text('Qty', 300, yStart, { width: 50, align: 'center' });
        doc.text('Price', 360, yStart, { width: 80, align: 'right' });
        doc.text('Total', 470, yStart, { width: 80, align: 'right' });

        doc.moveTo(50, yStart + 12).lineTo(550, yStart + 12).stroke();
        let y = yStart + 25;

        sale.items.forEach(item => {
            doc.text(item.name, 50, y, { width: 140 });
            doc.text(item.batchNumber, 200, y, { width: 90 });
            doc.text(item.quantity.toString(), 300, y, { width: 50, align: 'center' });
            doc.text(item.salePrice.toFixed(2), 360, y, { width: 80, align: 'right' });
            doc.text(item.total.toFixed(2), 470, y, { width: 80, align: 'right' });
            y += 20;
        });

        y += 10;
        doc.moveTo(350, y).lineTo(550, y).stroke();
        y += 15;
        doc.text('Subtotal:', 360, y, { width: 100, align: 'right' });
        doc.text(sale.subtotal.toFixed(2), 470, y, { width: 80, align: 'right' });
        y += 20;
        if (sale.discountAmount > 0) {
            doc.text('Discount:', 360, y, { width: 100, align: 'right' });
            if (sale.discountPercentage > 0) {
                doc.text(`-${sale.discountPercentage.toFixed(2)}% (-${sale.discountAmount.toFixed(2)})`, 470, y, { width: 80, align: 'right' });
            } else {
                doc.text(`-${sale.discountAmount.toFixed(2)}`, 470, y, { width: 80, align: 'right' });
            }
            y += 20;
        }
        doc.text('Total:', 360, y, { width: 100, align: 'right' });
        doc.text(sale.total.toFixed(2), 470, y, { width: 80, align: 'right' });
        y += 20;
        doc.text('Paid:', 360, y, { width: 100, align: 'right' });
        doc.text(sale.paidAmount.toFixed(2), 470, y, { width: 80, align: 'right' });
        if (sale.changeDue > 0) {
            y += 20;
            doc.text('Change:', 360, y, { width: 100, align: 'right' });
            doc.text(sale.changeDue.toFixed(2), 470, y, { width: 80, align: 'right' });
        }

        y += 30;
        doc.fontSize(12).text('Customer Information:', 50, y);
        y += 15;
        doc.text(`Name: ${sale.customerName || 'Guest'}`, 50, y);
        if (sale.customerPhone) {
            y += 15;
            doc.text(`Phone: ${sale.customerPhone}`, 50, y);
        }
        if (sale.customerEmail) {
            y += 15;
            doc.text(`Email: ${sale.customerEmail}`, 50, y);
        }

        // Notes
        if (sale.notes) {
            y += 20;
            doc.font('Helvetica-Oblique').text(`Notes: ${sale.notes}`, 50, y);
            doc.font('Helvetica');
        }

        doc.text('Thank you!', 50, Math.min(750, y + 100), { width: 500, align: 'center' });
        doc.end();
    } catch (err) {
        console.error('PDF Error:', err.message);
        res.status(500).json({ msg: 'PDF generation failed' });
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
