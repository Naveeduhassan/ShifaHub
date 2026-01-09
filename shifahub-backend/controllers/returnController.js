import Return from '../models/Return.js';
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import User from '../models/User.js';
import { logAudit } from '../services/auditService.js';

import PDFDocument from 'pdfkit';

// ✅ Process a Return
export const processReturn = async (req, res) => {
    const { invoiceNumber, items, reason, refundMethod } = req.body;
    const { storeId, id: userId } = req.user;

    try {
        // 1. Find Original Sale
        const sale = await Sale.findOne({ invoiceNumber, storeId });
        if (!sale) {
            return res.status(404).json({ msg: 'Original Invoice not found' });
        }

        // 2. Fetch Staff Details
        const staff = await User.findById(userId);

        // 3. Process Items & Update Stock
        let totalRefund = 0;
        const returnItems = [];

        for (const item of items) {
            // Verify item was in original sale
            const soldItem = sale.items.find(i =>
                i.medicineId.toString() === item.medicineId &&
                i.batchNumber === item.batchNumber
            );

            if (!soldItem) {
                throw new Error(`Item ${item.name} (Batch: ${item.batchNumber}) was not in this invoice`);
            }

            if (item.quantity > soldItem.quantity) {
                throw new Error(`Cannot return more than sold quantity for ${item.name}`);
            }

            const itemRefund = item.quantity * soldItem.salePrice;
            totalRefund += itemRefund;

            returnItems.push({
                medicineId: item.medicineId,
                name: item.name,
                batchNumber: item.batchNumber,
                quantity: item.quantity,
                unitPrice: soldItem.salePrice,
                subtotal: itemRefund,
                condition: item.condition
            });

            // ✅ Update Inventory Logic
            if (item.condition === 'Resellable') {
                await Medicine.updateOne(
                    { _id: item.medicineId, 'batches.batchNumber': item.batchNumber },
                    { $inc: { 'batches.$.quantity': item.quantity, totalStock: item.quantity } }
                );
            } else {
                // If damaged/expired, do NOT add to active stock. 
                // Ideally move to separate 'ExpiredStock' collection or flag batch.
                // For now, we just log it (or could add to a 'waste' field in Medicine).
                console.log(`Item ${item.name} mark as ${item.condition}. Not added to active inventory.`);
            }
        }

        // 4. Create Return Record
        const newReturn = new Return({
            storeId,
            originalSaleId: sale._id,
            originalInvoiceNumber: sale.invoiceNumber,
            returnedByStaffId: userId,
            returnedByEmployeeId: staff.employeeId || 'OWNER',
            originalSalesmanId: sale.createdBy,
            items: returnItems,
            totalRefundAmount: totalRefund,
            refundMethod,
            reason
        });

        await newReturn.save();

        // 5. ✅ Update Original Sale Document
        sale.refundedAmount = (sale.refundedAmount || 0) + totalRefund;

        // Determine Status
        if (Math.abs(sale.refundedAmount - sale.total) < 1) { // Floating point tolerance
            sale.paymentStatus = 'Refunded';
        } else {
            sale.paymentStatus = 'Partially Returned';
        }

        // Push to returns history in Sale doc
        sale.returns.push({
            date: new Date(),
            reason,
            totalAmount: totalRefund,
            returnedByEmployeeId: staff.employeeId || 'OWNER',
            items: returnItems.map(i => ({
                medicineId: i.medicineId,
                batchNumber: i.batchNumber,
                quantity: i.quantity,
                amount: i.subtotal
            }))
        });

        await sale.save();

        // ✅ Log Audit
        await logAudit({
            storeId,
            staffId: userId,
            action: 'RETURN_PROCESSED',
            details: `Return processed for Invoice #${invoiceNumber}. Refund: PKR ${totalRefund}`,
            metadata: { returnId: newReturn._id, invoiceNumber, refund: totalRefund, reason },
            req
        });

        res.json({ msg: 'Return processed successfully', returnId: newReturn._id });

    } catch (err) {
        console.error('Return Error:', err.message);
        res.status(500).json({ msg: err.message || 'Server Error' });
    }
};

// ✅ Get Returns History
export const getReturns = async (req, res) => {
    try {
        const returns = await Return.find({ storeId: req.storeId })
            .sort({ createdAt: -1 })
            .populate('returnedByStaffId', 'name employeeId')
            .limit(50);
        res.json({ returns });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
// ✅ Generate Return PDF (Credit Note)
export const generateReturnPDF = async (req, res) => {
    try {
        const returnId = req.params.id;
        const returnRecord = await Return.findById(returnId)
            .populate('storeId')
            .populate('originalSaleId')
            .populate('returnedByStaffId', 'name employeeId'); // Populate to get name if snapshot is missing

        if (!returnRecord) {
            return res.status(404).json({ msg: 'Return record not found' });
        }

        const store = returnRecord.storeId;
        const sale = returnRecord.originalSaleId;

        const doc = new PDFDocument({ margin: 40, size: 'A4' });
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename=credit-note-${returnRecord._id}.pdf`);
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
        doc.fontSize(18).font('Helvetica-Bold').fillColor('#ef4444').text('CREDIT NOTE / REFUND', { align: 'center' });
        doc.fillColor('#000000');
        doc.moveDown(1);

        // --- INFO COLUMNS (Left: Customer, Right: Ref) ---
        const yStart = doc.y;

        // Left Column: Customer
        doc.fontSize(10).font('Helvetica-Bold').text('Bill To (Customer):', 40, yStart);
        doc.font('Helvetica').text(sale?.customerName || returnRecord.customerName || 'Guest', 40, yStart + 15);
        if (sale?.customerPhone) doc.text(`Phone: ${sale.customerPhone}`, 40, yStart + 28);

        // Right Column: Details
        const rightColX = 350;
        doc.font('Helvetica-Bold').text('Return Details:', rightColX, yStart);

        doc.font('Helvetica').text('Return ID:', rightColX, yStart + 15);
        doc.text(returnRecord._id.toString().substring(0, 16) + '...', rightColX + 70, yStart + 15);

        doc.text('Date:', rightColX, yStart + 28);
        doc.text(new Date(returnRecord.createdAt).toLocaleDateString(), rightColX + 70, yStart + 28);

        doc.text('Time:', rightColX, yStart + 41);
        doc.text(new Date(returnRecord.createdAt).toLocaleTimeString(), rightColX + 70, yStart + 41);

        doc.text('Ref Invoice:', rightColX, yStart + 54);
        doc.text(returnRecord.originalInvoiceNumber, rightColX + 70, yStart + 54);

        // Staff Info (Enhanced)
        const staffSnapshot = returnRecord.returnedByEmployeeId || 'Unknown';
        // If snapshot implies ID only (no parens), try to construct it better
        let displayStaff = staffSnapshot;
        if (!staffSnapshot.includes('(') && returnRecord.returnedByStaffId?.name) {
            displayStaff = `${returnRecord.returnedByStaffId.name} (${returnRecord.returnedByStaffId.employeeId || 'STAFF'})`;
        }

        doc.font('Helvetica-Bold').fillColor('#1e293b').text('Processed By:', rightColX, yStart + 75);
        doc.font('Helvetica').text(displayStaff, rightColX + 70, yStart + 75);
        doc.fillColor('#000000');

        doc.moveDown(5);

        // --- ITEMS TABLE ---
        const tableTop = doc.y + 20;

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

        returnRecord.items.forEach((item, i) => {
            // Alternating row color
            if (i % 2 !== 0) {
                doc.rect(40, y - 5, 515, 20).fill('#f8fafc');
                doc.fill('#000000');
            }

            doc.text(item.name, 50, y);
            doc.text(item.batchNumber, 250, y);
            doc.text(item.quantity.toString(), 320, y, { width: 50, align: 'center' });
            doc.text((item.unitPrice || 0).toFixed(2), 380, y, { width: 70, align: 'right' });
            doc.text((item.subtotal || 0).toFixed(2), 470, y, { width: 70, align: 'right' });
            y += 20;
        });

        // --- FOOTER TOTALS ---
        y += 10;
        doc.moveTo(40, y).lineTo(555, y).strokeColor('#e2e8f0').stroke();
        y += 15;

        // Reason
        doc.font('Helvetica-Bold').text('Reason for Return:', 40, y);
        doc.font('Helvetica').text(returnRecord.reason, 140, y);

        // Total Box
        doc.rect(350, y - 10, 205, 40).fill('#fee2e2'); // Light red bg for negative/refund
        doc.fill('#991b1b'); // Dark red text
        doc.font('Helvetica-Bold').fontSize(12);
        doc.text('Total Refunded:', 370, y + 5);
        doc.text((returnRecord.totalRefundAmount || 0).toFixed(2) + ' PKR', 450, y + 5, { align: 'right', width: 90 });

        doc.end();

    } catch (err) {
        console.error('PDF Error:', err);
        res.status(500).json({ msg: 'Error generating PDF' });
    }
};
