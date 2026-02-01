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

            // Header Box
            doc.rect(30, y, 535, 65).fill('#f8fafc');

            // Add Logo if exists
            if (store?.receiptSettings?.showLogo && store?.logoUrl) {
                try {
                    const logoPath = path.join(process.cwd(), store.logoUrl);
                    doc.image(logoPath, 40, y + 10, { height: 45 });
                    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(18).text(store?.name || 'SHIFA HUB PHARMACY', 100, y + 10);
                    doc.fontSize(8).font('Helvetica').fillColor('#64748b').text(`${store?.address || ''}`, 100, y + 30);
                    doc.text(`Phone: ${store?.phone || ''} | GST: ${store?.gstNumber || ''} | NTN: ${store?.ntn || ''}`, 100, y + 42);
                } catch (logoErr) {
                    // Fallback if logo fails
                    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(18).text(store?.name || 'SHIFA HUB PHARMACY', 40, y + 10);
                    doc.fontSize(8).font('Helvetica').fillColor('#64748b').text(`${store?.address || ''}`, 40, y + 30);
                    doc.text(`Phone: ${store?.phone || ''} | NTN/License: ${store?.licenseNumber || 'Pending'}`, 40, y + 42);
                }
            } else {
                doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(18).text(store?.name || 'SHIFA HUB PHARMACY', 40, y + 10);
                doc.fontSize(8).font('Helvetica').fillColor('#64748b').text(`${store?.address || ''}`, 40, y + 30);
                doc.text(`Phone: ${store?.phone || ''} | GST: ${store?.gstNumber || ''} | NTN/License: ${store?.licenseNumber || 'Pending'}`, 40, y + 42);
            }

            doc.font('Helvetica-Bold').fontSize(12).fillColor('#ef4444').text('*** RETURN INVOICE ***', 400, y + 10, { width: 150, align: 'right' });
            doc.fontSize(10).fillColor('#64748b').text(title, 400, y + 25, { width: 150, align: 'right' });
            y += 80;

            // Info Grid
            const col1 = 40;
            const col2 = 220;
            const col3 = 400;

            doc.fontSize(8).fillColor('#94a3b8').font('Helvetica-Bold');
            doc.text('BILL DETAILS', col1, y);
            doc.text('CUSTOMER DETAILS', col2, y);
            doc.text('STAFF DETAILS', col3, y);

            y += 12;
            doc.fontSize(9).fillColor('#1e293b').font('Helvetica');
            doc.text(`Return Invoice No: R-${returnRecord._id.toString().slice(-6).toUpperCase()}`, col1, y);
            doc.text(`Original Sale Invoice: S-${returnRecord.originalInvoiceNumber}`, col1, y + 12);
            doc.text(`Date: ${new Date(returnRecord.createdAt).toLocaleDateString()}`, col1, y + 24);
            doc.text(`Time: ${new Date(returnRecord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, col1, y + 36);

            doc.text(`Name: ${returnRecord.customerName || 'Guest'}`, col2, y);
            doc.text(`Phone: ${returnRecord.originalSaleId?.customerPhone || '03XX-XXXXXXX'}`, col2, y + 12);
            doc.text(`Return Mode: ${returnRecord.returnType}`, col2, y + 24);

            const staffName = returnRecord.returnedByStaffName || returnRecord.returnedByStaffId?.name || 'Admin';
            const staffRole = returnRecord.returnedByStaffRole || 'Manager';
            doc.text(`Handled By: ${staffName}`, col3, y);
            doc.text(`Staff ID: ${returnRecord.returnedByEmployeeId || 'OWNER'}`, col3, y + 12);
            doc.text(`Role: ${staffRole}`, col3, y + 24);

            y += 55;

            // Items Table
            doc.rect(30, y, 535, 20).fill('#1e293b');
            doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
            doc.text('MEDICINE', 40, y + 6);
            doc.text('BATCH', 200, y + 6);
            doc.text('EXPIRY', 270, y + 6);
            doc.text('QTY', 340, y + 6, { width: 30, align: 'center' });
            doc.text('RATE', 380, y + 6, { width: 60, align: 'right' });
            doc.text('TOTAL', 450, y + 6, { width: 100, align: 'right' });

            y += 25;
            doc.fillColor('#1e293b').font('Helvetica').fontSize(9);
            returnRecord.items.forEach((item, i) => {
                if (i > 0) doc.moveTo(35, y - 2).lineTo(560, y - 2).strokeColor('#f1f5f9').stroke();

                doc.text(item.name, 40, y, { width: 155 });
                doc.text(item.batchNumber, 200, y);
                doc.text(item.expiryDate ? new Date(item.expiryDate).toLocaleDateString('en-GB', { month: '2-digit', year: 'numeric' }) : '-', 270, y);
                doc.text(item.quantity.toString(), 340, y, { width: 30, align: 'center' });
                doc.text(item.unitPrice.toLocaleString(), 380, y, { width: 60, align: 'right' });
                doc.text(item.subtotal.toLocaleString(), 450, y, { width: 100, align: 'right' });
                y += 18;
            });

            // Financial Summary (Step 7)
            y += 5;
            doc.moveTo(350, y).lineTo(560, y).strokeColor('#1e293b').stroke();
            y += 10;

            const drawSummaryRow = (label, value, isBold = false) => {
                if (isBold) doc.font('Helvetica-Bold');
                else doc.font('Helvetica');
                doc.text(label, 350, y, { width: 120, align: 'right' });
                doc.text(value, 480, y, { width: 80, align: 'right' });
                y += 15;
            };

            const grossReturn = returnRecord.items.reduce((acc, i) => acc + i.subtotal, 0);
            drawSummaryRow('Sub Total:', grossReturn.toLocaleString());

            if (returnRecord.totalGstRefunded > 0) drawSummaryRow('GST Recovered:', returnRecord.totalGstRefunded.toLocaleString());
            if (returnRecord.totalAdvanceTaxRefunded > 0) drawSummaryRow('Adv Tax Rec:', returnRecord.totalAdvanceTaxRefunded.toLocaleString());
            if (returnRecord.totalSaleTaxRefunded > 0) drawSummaryRow('Sale Tax Rec:', returnRecord.totalSaleTaxRefunded.toLocaleString());
            if (returnRecord.totalTaxRefunded > 0 && !returnRecord.totalGstRefunded && !returnRecord.totalAdvanceTaxRefunded && !returnRecord.totalSaleTaxRefunded) {
                drawSummaryRow('Tax Recovery:', returnRecord.totalTaxRefunded.toLocaleString());
            }
            if (returnRecord.totalTaxRefunded > 0 && !returnRecord.totalGstRefunded) {
                drawSummaryRow('GST (0%):', '0.00');
            }

            if (returnRecord.originalDiscount > 0) {
                const perc = returnRecord.originalDiscountPercentage?.toFixed(2) || '0.00';
                const discAmt = (grossReturn * returnRecord.originalDiscountPercentage / 100);
                drawSummaryRow(`Discount (${perc}%):`, `-${discAmt.toLocaleString()}`);
            }

            drawSummaryRow('Total Return:', `PKR ${returnRecord.calculatedRefundAmount?.toLocaleString()}`, true);

            // New Balance Integration
            const prevBalance = Math.max(0, (returnRecord.originalTotal || 0) - (returnRecord.originalPaidAmount || 0));
            const diff = (returnRecord.calculatedRefundAmount || 0) - (returnRecord.totalRefundAmount || 0);
            const newBalance = Math.max(0, prevBalance - diff);

            y += 5;
            drawSummaryRow('Original Bill Total:', `${(returnRecord.originalTotal || 0).toLocaleString()}`);
            drawSummaryRow('Original Paid:', `${(returnRecord.originalPaidAmount || 0).toLocaleString()}`);

            y += 2;
            doc.rect(340, y, 225, 20).fill('#f1f5f9');
            doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(9).text('NEW BALANCE DUE:', 350, y + 5);
            doc.text(`PKR ${newBalance.toLocaleString()}`, 480, y + 5, { width: 80, align: 'right' });

            y += 30;

            // Return Mode & Reason (Step 8 & 9)
            doc.fontSize(8).fillColor('#64748b').font('Helvetica-Bold').text('RETURN MODE:', 40, y);
            doc.text('RETURN REASON:', 220, y);
            y += 12;
            doc.fontSize(9).fillColor('#1e293b').font('Helvetica').text(`[X] ${returnRecord.returnType}`, 40, y);
            doc.text(returnRecord.reason || 'Not Specified', 220, y, { width: 300 });

            // Footer (Step 11)
            y += 10;
            doc.fontSize(8).fillColor('#64748b').text('Thank You for Trusting Us', 400, y - 5, { width: 160, align: 'right' });
            doc.font('Helvetica-Bold').text('Software Powered by ShifaHub', 400, y + 5, { width: 160, align: 'right' });

            return y + 25;
        };

        // Draw Copy 1 (Customer)
        drawReceipt(30, 'CUSTOMER COPY');

        // Perforation Line
        doc.moveTo(30, 410).lineTo(565, 410).dash(5, { space: 5 }).strokeColor('#cbd5e1').stroke();

        // Draw Copy 2 (Store)
        drawReceipt(430, 'STORE RECORD COPY');

        doc.end();
    } catch (err) {
        console.error('Pro PDF Gen Error:', err);
        res.status(500).json({ msg: 'Server error generating professional receipt' });
    }
};
