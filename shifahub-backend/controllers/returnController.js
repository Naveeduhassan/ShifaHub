import Return from '../models/Return.js';
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import User from '../models/User.js';
import { logAudit } from '../services/auditService.js';

import PDFDocument from 'pdfkit';
import path from 'path';

// ✅ Process a Return
export const processReturn = async (req, res) => {
    const { invoiceNumber, items, reason, refundMethod, manualRefundAmount, returnType = 'Cash Return' } = req.body;
    const { storeId, id: userId } = req.user;

    try {
        // 1. Find Original Sale
        const sale = await Sale.findOne({ invoiceNumber, storeId }).populate('customerId');
        if (!sale) {
            return res.status(404).json({ msg: 'Original Invoice not found' });
        }


        // 3. Fetch Staff Details
        const staff = await User.findById(userId);

        // 4. Process Items & Update Stock
        let totalGrossRefund = 0;
        let totalTaxRefund = 0;
        let totalGstRefund = 0;
        let totalAdvanceTaxRefund = 0;
        let totalSaleTaxRefund = 0;
        const returnItems = [];

        // Original Discount Percentage for pro-rated calculation
        const discountPercent = sale.discountPercentage || 0;
        const overallTaxRatio = sale.taxAmount / (sale.subtotal || 1); // For older records fallback

        for (const item of items) {
            // Verify item was in original sale
            const soldItem = sale.items.find(i =>
                i.medicineId.toString() === item.medicineId &&
                i.batchNumber === item.batchNumber
            );

            if (!soldItem) {
                throw new Error(`Item ${item.name} (Batch: ${item.batchNumber}) was not in this invoice`);
            }

            // Calculate max returnable
            const previouslyReturned = sale.returns?.reduce((acc, r) => {
                const rItem = r.items.find(ri => ri.batchNumber === item.batchNumber && ri.medicineId.toString() === item.medicineId);
                return acc + (rItem ? rItem.quantity : 0);
            }, 0) || 0;
            const maxReturnable = soldItem.quantity - previouslyReturned;

            if (item.quantity > maxReturnable) {
                throw new Error(`Cannot return ${item.quantity} of ${item.name}. Only ${maxReturnable} remaining returnable.`);
            }

            const itemGrossValue = item.quantity * soldItem.salePrice;
            totalGrossRefund += itemGrossValue;

            // Calculate Tax for this item
            const gstRate = soldItem.gstRate || 0;
            const advanceTaxRate = soldItem.advanceTaxRate || 0;
            const saleTaxRate = soldItem.saleTaxRate || 0;

            const gstAmt = (itemGrossValue * gstRate) / 100;
            const advTaxAmt = (itemGrossValue * advanceTaxRate) / 100;
            const sTaxAmt = (itemGrossValue * saleTaxRate) / 100;

            const itemTaxAmount = gstAmt + advTaxAmt + sTaxAmt;

            totalTaxRefund += itemTaxAmount;
            totalGstRefund += gstAmt;
            totalAdvanceTaxRefund += advTaxAmt;
            totalSaleTaxRefund += sTaxAmt;

            // Fetch medicine for expiry info
            const medicine = await Medicine.findOne({ _id: item.medicineId, storeId });
            const batchInfo = medicine?.batches.find(b => b.batchNumber === item.batchNumber);

            returnItems.push({
                medicineId: item.medicineId,
                name: item.name,
                batchNumber: item.batchNumber,
                expiryDate: batchInfo?.expiry, // Pro Audit
                quantity: item.quantity,
                unitPrice: soldItem.salePrice,
                subtotal: itemGrossValue,
                taxRate: (gstRate + advanceTaxRate + saleTaxRate),
                taxAmount: itemTaxAmount,
                gstAmount: gstAmt,
                advanceTaxAmount: advTaxAmt,
                saleTaxAmount: sTaxAmt,
                condition: item.condition
            });

            // ✅ Update Inventory Logic
            if (item.condition === 'Resellable') {
                await Medicine.updateOne(
                    { _id: item.medicineId, 'batches.batchNumber': item.batchNumber },
                    { $inc: { 'batches.$.quantity': item.quantity, totalStock: item.quantity } }
                );
            }
        }

        // Pro-rated Net Refund Calculation
        const totalDiscountOnReturn = ((totalGrossRefund + totalTaxRefund) * discountPercent) / 100;
        const totalNetValue = totalGrossRefund + totalTaxRefund - totalDiscountOnReturn;

        const actualCashRefund = (manualRefundAmount !== undefined && manualRefundAmount !== '')
            ? Number(manualRefundAmount)
            : (returnType === 'Cash Return' ? totalNetValue : 0);

        // 5. Create Return Record
        const newReturn = new Return({
            storeId,
            originalSaleId: sale._id,
            originalInvoiceNumber: sale.invoiceNumber,
            customerName: sale.customerName || 'Guest',
            returnedByStaffId: userId,
            returnedByEmployeeId: staff.employeeId || 'OWNER',
            returnedByStaffName: staff.name,
            returnedByStaffRole: staff.role || 'Pharmacist', // Snapshot
            originalSalesmanId: sale.createdBy,
            billingStaffName: sale.salesmanName || 'Unknown',
            billingStaffEmployeeId: sale.salesmanEmployeeId || 'OWNER',
            items: returnItems,
            totalRefundAmount: actualCashRefund, // Actual cash given back
            totalTaxRefunded: totalTaxRefund,
            totalGstRefunded: totalGstRefund,
            totalAdvanceTaxRefunded: totalAdvanceTaxRefund,
            totalSaleTaxRefunded: totalSaleTaxRefund,
            calculatedRefundAmount: totalNetValue, // System calculated Net
            isManualRefund: (manualRefundAmount !== undefined && manualRefundAmount !== ''),
            originalTotal: sale.total,
            originalSubtotal: sale.subtotal,
            originalPaidAmount: sale.paidAmount,
            originalDiscount: sale.discountAmount || 0,
            originalDiscountPercentage: sale.discountPercentage || 0,
            originalNotes: sale.notes || '',
            refundMethod,
            returnType,
            reason
        });

        await newReturn.save();

        // 6. ✅ Update Original Sale Document
        sale.refundedAmount = (sale.refundedAmount || 0) + totalNetValue;

        // Determine Status
        if (Math.abs(sale.refundedAmount - sale.total) < 1) {
            sale.paymentStatus = 'Refunded';
        } else {
            sale.paymentStatus = 'Partially Returned';
        }

        // Push snapshot to sale.returns
        sale.returns.push({
            date: new Date(),
            reason,
            totalRefund: totalNetValue,
            returnId: newReturn._id,
            returnedByEmployeeId: staff.employeeId || 'OWNER',
            items: returnItems.map(i => ({
                medicineId: i.medicineId,
                name: i.name,
                batchNumber: i.batchNumber,
                quantity: i.quantity,
                refundAmount: i.subtotal - (i.subtotal * discountPercent / 100) // Pro-rated net
            }))
        });

        await sale.save();

        // 7. ✅ Ledger Integration (Adjusting Customer Balance)
        if (sale.customerId) {
            const customer = sale.customerId; // Already populated

            // Value to apply to debt = Net Item Value - Cash already given back
            const debtReduction = totalNetValue - actualCashRefund;

            if (debtReduction !== 0) {
                const currentBalance = customer.outstandingBalance || 0;

                if (debtReduction > currentBalance) {
                    // Reduce all debt and put excess in credit
                    const excess = debtReduction - currentBalance;
                    customer.outstandingBalance = 0;
                    customer.credit = (customer.credit || 0) + excess;
                } else {
                    customer.outstandingBalance = currentBalance - debtReduction;
                }

                await customer.save();

                // Record in Ledger
                const ledgerEntry = new CustomerLedger({
                    storeId,
                    customerId: customer._id,
                    saleId: sale._id,
                    type: 'Return',
                    description: `Return for #${sale.invoiceNumber} (${returnType})`,
                    totalAmount: -totalNetValue,
                    paidAmount: -actualCashRefund,
                    balance: -debtReduction,
                    runningBalance: customer.outstandingBalance,
                    customerCredit: customer.credit,
                    receivedBy: staff.name,
                    createdBy: userId
                });
                await ledgerEntry.save();
            }
        }

        // 8. ✅ Log System Audit
        await logAudit({
            storeId,
            staffId: userId,
            action: 'RETURN_PROCESSED',
            details: `Pro Return [${returnType}] for #${invoiceNumber}. Net Value: ${totalNetValue}, Cash Refund: ${actualCashRefund}`,
            metadata: {
                returnId: newReturn._id,
                invoiceNumber,
                netValue: totalNetValue,
                cashRefund: actualCashRefund,
                returnType,
                ip: req.ip || req.connection.remoteAddress
            },
            req
        });

        res.json({ msg: 'Return processed successfully', returnId: newReturn._id, return: newReturn });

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
            .limit(10); // Only need last 10 for the audit pane, but keeping limit reasonable
        res.json({ returns });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
// ✅ Generate Return PDF (2-Copy Mall Style)
export const generateReturnPDF = async (req, res) => {
    try {
        const returnId = req.params.id;
        const returnRecord = await Return.findById(returnId)
            .populate('storeId')
            .populate('originalSaleId')
            .populate('returnedByStaffId', 'name employeeId role');

        if (!returnRecord) {
            return res.status(404).json({ msg: 'Return record not found' });
        }

        const doc = new PDFDocument({ margin: 30, size: 'A4' });
        const chunks = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename=credit-note-${returnRecord._id}.pdf`);
            res.send(Buffer.concat(chunks));
        });

        const store = returnRecord.storeId;

        // --- Reusable Layout Function ---
        const drawReceipt = (startY, title) => {
            let y = startY;

            // Header (Modern Minimalist)
            doc.fillColor('#000000').font('Helvetica-Bold').fontSize(22).text('SHIFAHUB', 40, y + 10);
            doc.fontSize(9).font('Helvetica-Bold').text('RETURN CREDIT NOTE', 40, y + 35);
            
            doc.font('Helvetica').fillColor('#4a5568').fontSize(8);
            doc.text(store?.name?.toUpperCase() || '', 40, y + 50);
            doc.text(`${store?.address || ''}`, 40, y + 60, { width: 250 });
            doc.text(`TEL: ${store?.phone || ''} | DL: ${store?.licenseNumber || ''}`, 40, y + 70);

            // Title Tag (Right Side)
            doc.fillColor('#ef4444').font('Helvetica-Bold').fontSize(14).text(title.toUpperCase(), 400, y + 10, { width: 150, align: 'right' });
            doc.fontSize(9).fillColor('#4a5568').text(`RET-NO: R-${returnRecord._id.toString().slice(-6).toUpperCase()}`, 400, y + 30, { width: 150, align: 'right' });
            doc.text(`DATE: ${new Date(returnRecord.createdAt).toLocaleDateString('en-GB')}`, 400, y + 42, { width: 150, align: 'right' });

            // Header Line
            doc.moveTo(30, y + 85).lineTo(565, y + 85).lineWidth(0.5).stroke('#000000');
            y += 100;

            // Info Grid
            const col1 = 40;
            const col2 = 220;
            const col3 = 400;

            doc.fontSize(8).fillColor('#000000').font('Helvetica-Bold');
            doc.text('ORIGINAL BILL', col1, y);
            doc.text('CUSTOMER', col2, y);
            doc.text('STAFF', col3, y);

            y += 12;
            doc.fontSize(9).fillColor('#4a5568').font('Helvetica');
            doc.text(`INV-NO: S-${returnRecord.originalInvoiceNumber}`, col1, y);
            doc.text(`MODE: ${returnRecord.returnType}`, col1, y + 12);

            doc.text(returnRecord.customerName?.toUpperCase() || 'GUEST', col2, y);
            doc.text(returnRecord.originalSaleId?.customerPhone || '', col2, y + 12);

            const staffName = returnRecord.returnedByStaffName || 'ADMIN';
            doc.text(staffName.toUpperCase(), col3, y);
            doc.text(`ID: ${returnRecord.returnedByEmployeeId || 'OWNER'}`, col3, y + 12);

            y += 45;

            // Items Table Header
            doc.rect(30, y, 535, 20).fill('#f8fafc');
            doc.fillColor('#000000').font('Helvetica-Bold').fontSize(8);
            doc.text('MEDICINE DESCRIPTION', 40, y + 6);
            doc.text('BATCH', 200, y + 6);
            doc.text('EXPIRY', 270, y + 6);
            doc.text('QTY', 340, y + 6, { width: 30, align: 'center' });
            doc.text('RATE', 380, y + 6, { width: 60, align: 'right' });
            doc.text('TOTAL', 450, y + 6, { width: 100, align: 'right' });

            doc.moveTo(30, y + 20).lineTo(565, y + 20).lineWidth(0.5).stroke('#000000');
            
            y += 28;
            doc.fillColor('#4a5568').font('Helvetica').fontSize(9);
            returnRecord.items.forEach((item, i) => {
                doc.fillColor('#000000').text(item.name.toUpperCase(), 40, y, { width: 155 });
                doc.fillColor('#4a5568');
                doc.text(item.batchNumber, 200, y);
                doc.text(item.expiryDate ? new Date(item.expiryDate).toLocaleDateString('en-GB', { month: '2-digit', year: 'numeric' }) : '-', 270, y);
                doc.text(item.quantity.toString(), 340, y, { width: 30, align: 'center' });
                doc.text(item.unitPrice.toLocaleString(), 380, y, { width: 60, align: 'right' });
                doc.text(item.subtotal.toLocaleString(), 450, y, { width: 100, align: 'right' });
                
                doc.moveTo(30, y + 15).lineTo(565, y + 15).lineWidth(0.1).stroke('#e2e8f0');
                y += 22;
            });

            // Financial Summary
            y += 10;
            const drawSummaryRow = (label, value, isBold = false) => {
                doc.fillColor(isBold ? '#000000' : '#4a5568');
                if (isBold) doc.font('Helvetica-Bold'); else doc.font('Helvetica');
                doc.text(label, 350, y, { width: 120, align: 'right' });
                doc.text(value, 480, y, { width: 80, align: 'right' });
                y += 16;
            };

            const grossReturn = returnRecord.items.reduce((acc, i) => acc + i.subtotal, 0);
            drawSummaryRow('GROSS RETURN', grossReturn.toLocaleString());
            if (returnRecord.totalTaxRefunded > 0) drawSummaryRow('TAX RECOVERY', returnRecord.totalTaxRefunded.toLocaleString());
            if (returnRecord.originalDiscount > 0) {
                const discAmt = (grossReturn * returnRecord.originalDiscountPercentage / 100);
                drawSummaryRow('DISC ADJUSTMENT', `-${discAmt.toLocaleString()}`);
            }

            doc.moveTo(350, y).lineTo(565, y).lineWidth(0.5).stroke('#000000');
            y += 8;
            drawSummaryRow('REFUND VALUE', `PKR ${returnRecord.calculatedRefundAmount?.toLocaleString()}`, true);

            y += 20;
            doc.fontSize(8).fillColor('#000000').font('Helvetica-Bold').text('RETURN REASON:', 40, y);
            doc.font('Helvetica').fillColor('#4a5568').text(returnRecord.reason?.toUpperCase() || 'NOT SPECIFIED', 140, y, { width: 250 });

            // Footer
            doc.fillColor('#94a3b8').font('Helvetica').fontSize(7).text('SHIFAHUB DIGITAL RETURN SYSTEM | DATA RECONCILIATION GUARANTEED', 40, 782, { align: 'center', width: 515 });
            doc.fillColor('#cbd5e1').fontSize(5.5).text('SOFTWARE BY : NH TECHLABS', 40, 790, { align: 'center', width: 515 });

            return y + 25;
        };

        // Draw Copy 1 (Customer)
        drawReceipt(30, 'CUSTOMER COPY');

        // Perforation Line
        doc.moveTo(30, 410).lineTo(565, 410).dash(5, { space: 5 }).strokeColor('#e2e8f0').stroke();

        // Draw Copy 2 (Store)
        drawReceipt(430, 'STORE COPY');

        doc.end();
    } catch (err) {
        console.error('Pro PDF Gen Error:', err);
        res.status(500).json({ msg: 'Server error generating professional receipt' });
    }
};
