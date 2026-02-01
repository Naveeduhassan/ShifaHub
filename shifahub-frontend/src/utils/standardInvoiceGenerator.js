
import api from '../utils/axios';

/**
 * Generates HTML for a professional A4/A5 Standard Invoice.
 * Focuses on transparency, branding, and audit requirements.
 */
export const generateStandardInvoiceHtml = (store, record, type = 'sale') => {
    if (!record) return '';

    const isReturn = type === 'return';
    const logoSrc = store?.logoUrl ? `${api.defaults.baseURL.replace('/api', '')}${store.logoUrl}` : '';
    const invNo = type === 'return' ? `R-${record._id?.toString().slice(-6).toUpperCase()}` : (record.invoiceNumber || record._id);
    const date = new Date(record.createdAt || Date.now());
    const items = record.items || [];

    const subtotal = type === 'return'
        ? items.reduce((sum, item) => sum + (item.subtotal || 0), 0)
        : (record.subtotal || 0);

    const total = type === 'return'
        ? (record.totalRefundAmount || record.calculatedRefundAmount || subtotal)
        : (record.total || 0);

    return `
    <html>
        <head>
            <title>Invoice - ${invNo}</title>
            <style>
                @page { size: A4; margin: 15mm; }
                body {
                    font-family: 'Inter', sans-serif;
                    color: #1a202c;
                    margin: 0;
                    padding: 0;
                    font-size: 10pt;
                    line-height: 1.5;
                }
                .container { max-width: 100%; margin: 0 auto; }
                .header { display: flex; justify-content: space-between; border-bottom: 2px solid #edf2f7; padding-bottom: 5mm; margin-bottom: 10mm; }
                .store-info h1 { margin: 0; font-size: 24pt; color: #2d3748; }
                .store-details { font-size: 9pt; color: #718096; margin-top: 2mm; }
                .invoice-meta { text-align: right; }
                .invoice-title { font-size: 20pt; font-weight: 800; color: ${isReturn ? '#e53e3e' : '#3182ce'}; text-transform: uppercase; margin: 0; }
                .meta-grid { display: grid; grid-template-columns: auto auto; gap: 2mm 5mm; margin-top: 5mm; text-align: left; }
                .meta-label { font-weight: 600; color: #a0aec0; text-transform: uppercase; font-size: 8pt; }
                .meta-value { font-weight: 700; color: #2d3748; }
                
                .customer-section { display: grid; grid-template-columns: 1fr 1fr; gap: 10mm; margin-bottom: 10mm; }
                .section-box { background: #f7fafc; padding: 5mm; border-radius: 2mm; }
                .section-title { font-size: 8pt; font-weight: 800; color: #a0aec0; text-transform: uppercase; margin-bottom: 2mm; border-bottom: 1px solid #e2e8f0; padding-bottom: 1mm; }

                table { width: 100%; border-collapse: collapse; margin-bottom: 10mm; }
                th { background: #f8fafc; text-align: left; padding: 3mm; font-size: 8pt; font-weight: 800; color: #718096; text-transform: uppercase; border-bottom: 2px solid #edf2f7; }
                td { padding: 3mm; border-bottom: 1px solid #edf2f7; vertical-align: top; }
                .item-name { font-weight: 700; color: #2d3748; font-size: 10pt; }
                .item-meta { font-size: 8pt; color: #718096; margin-top: 1mm; }

                .summary-section { display: flex; justify-content: flex-end; }
                .summary-table { width: 80mm; }
                .summary-row { display: flex; justify-content: space-between; padding: 2mm 0; border-bottom: 1px solid #f7fafc; }
                .summary-label { color: #718096; }
                .summary-value { font-weight: 700; color: #2d3748; }
                .grand-total { background: #3182ce; color: white; padding: 4mm; border-radius: 2mm; margin-top: 4mm; display: flex; justify-content: space-between; font-size: 14pt; font-weight: 800; }
                .refund-total { background: #e53e3e; }

                .footer { margin-top: 20mm; border-top: 2px solid #edf2f7; padding-top: 5mm; display: flex; justify-content: space-between; align-items: center; }
                .qr-section { display: flex; align-items: center; gap: 4mm; }
                .qr-code { width: 25mm; height: 25mm; border: 1px solid #e2e8f0; padding: 1mm; border-radius: 1mm; }
                .terms { font-size: 8pt; color: #a0aec0; max-width: 60%; }
                .badge { display: inline-block; padding: 1mm 2mm; border-radius: 4mm; font-size: 7pt; font-weight: 800; text-transform: uppercase; }
                .badge-blue { background: #ebf8ff; color: #3182ce; }
                .badge-red { background: #fff5f5; color: #e53e3e; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <div class="store-info">
                        ${logoSrc ? `<img src="${logoSrc}" style="height: 15mm; margin-bottom: 2mm;" />` : ''}
                        <h1>${store?.name || 'ShifaHub Pharmacy'}</h1>
                        <div class="store-details">
                            ${store?.address || 'Timergara, Dir Lower'}<br>
                            Phone: ${store?.phone || ''} | Email: ${store?.email || ''}<br>
                            ${store?.licenseNumber ? `Drug License: ${store.licenseNumber}` : ''}
                            ${store?.gstNumber ? ` | GST: ${store.gstNumber}` : ''}
                            ${store?.ntn ? ` | NTN: ${store.ntn}` : ''}
                        </div>
                    </div>
                    <div class="invoice-meta">
                        <h2 class="invoice-title">${isReturn ? 'Credit Note' : 'Tax Invoice'}</h2>
                        <div class="meta-grid">
                            <span class="meta-label">Invoice No</span><span class="meta-value">${invNo}</span>
                            <span class="meta-label">Date</span><span class="meta-value">${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                            <span class="meta-label">Time</span><span class="meta-value">${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <span class="meta-label">Type</span><span class="meta-value">${isReturn ? 'RETURN' : 'SALE'}</span>
                        </div>
                    </div>
                </div>

                <div class="customer-section">
                    <div class="section-box">
                        <div class="section-title">Customer Information</div>
                        <div class="item-name">${record.customerName || 'Guest Customer'}</div>
                        <div class="item-meta">
                            ${record.customerPhone ? `Phone: ${record.customerPhone}<br>` : ''}
                            ${record.customerEmail ? `Email: ${record.customerEmail}` : ''}
                            ${record.customerId ? `<br>A/C ID: ${record.customerId.toString().slice(-6).toUpperCase()}` : ''}
                        </div>
                    </div>
                    <div class="section-box">
                        <div class="section-title">Billing Details</div>
                        <div class="meta-grid" style="margin-top: 0;">
                            <span class="meta-label">Served By</span><span class="meta-value">${record.returnedByEmployeeId ? `${record.returnedByStaffName} (${record.returnedByEmployeeId})` : (record.salesmanEmployeeId || record.salesmanName || record.returnedByStaffName || 'Pharmacist')}</span>
                            <span class="meta-label">Payment</span><span class="meta-value">${record.paymentMethod || 'Cash'}</span>
                            <span class="meta-label">Status</span><span class="meta-value">
                                <span class="badge ${isReturn ? 'badge-red' : 'badge-blue'}">${record.paymentStatus || 'Completed'}</span>
                            </span>
                        </div>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th style="width: 45%;">Item Description</th>
                            <th style="text-align: center;">Qty</th>
                            <th style="text-align: right;">Unit Price</th>
                            <th style="text-align: right;">Tax</th>
                            <th style="text-align: right;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                        <tr>
                            <td>
                                <div class="item-name">${item.name}</div>
                                <div class="item-meta">
                                    Batch: ${item.batchNumber || 'N/A'} | Exp: ${item.expiry ? new Date(item.expiry).toLocaleDateString([], { month: '2-digit', year: '2-digit' }) : '--'}
                                </div>
                            </td>
                            <td style="text-align: center;">${item.quantity}</td>
                            <td style="text-align: right;">${(item.salePrice || item.unitPrice)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td style="text-align: right;">
                                <div style="font-size: 8pt; font-weight: 600;">${(item.taxAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                                <div style="font-size: 7pt; opacity: 0.6;">(G:${item.gstRate || 0}%, A:${item.advanceTaxRate || 0}%, S:${item.saleTaxRate || 0}%)</div>
                            </td>
                            <td style="text-align: right; font-weight: 700;">${(item.total || item.subtotal || (item.salePrice * item.quantity))?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        </tr>`).join('')}
                    </tbody>
                </table>

                <div class="summary-section">
                    <div class="summary-table">
                        <div class="summary-row">
                            <span class="summary-label">Sub Total</span>
                            <span class="summary-value">PKR ${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        ${(record.discountAmount > 0 || record.originalDiscount > 0) ? `
                        <div class="summary-row">
                            <span class="summary-label">Discount Reversal</span>
                            <span class="summary-value" style="color: #e53e3e;">- PKR ${(record.discountAmount || record.originalDiscount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>` : ''}
                        
                        <div class="summary-row">
                            <span class="summary-label">GST ${isReturn ? 'Recovered' : 'Total'}</span>
                            <span class="summary-value">${(record.gstAmount || record.totalGstRefunded || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div class="summary-row">
                            <span class="summary-label">Adv Tax ${isReturn ? 'Rec' : 'Total'}</span>
                            <span class="summary-value">${(record.advanceTaxAmount || record.totalAdvanceTaxRefunded || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        ${(record.saleTaxAmount > 0 || record.totalSaleTaxRefunded > 0) ? `
                        <div class="summary-row">
                            <span class="summary-label">Sale Tax ${isReturn ? 'Rec' : 'Total'}</span>
                            <span class="summary-value">${(record.saleTaxAmount || record.totalSaleTaxRefunded || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>` : ''}
                        ${((record.taxAmount > 0 || record.totalTaxRefunded > 0) && !(record.gstAmount || record.totalGstRefunded) && !(record.advanceTaxAmount || record.totalAdvanceTaxRefunded) && !(record.saleTaxAmount || record.totalSaleTaxRefunded)) ? `
                        <div class="summary-row">
                            <span class="summary-label">Tax ${isReturn ? 'Recovery' : 'Total'}</span>
                            <span class="summary-value">${(record.taxAmount || record.totalTaxRefunded || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>` : ''}
                        
                        <div class="${isReturn ? 'grand-total refund-total' : 'grand-total'}">
                            <span>${isReturn ? 'NET REFUND' : 'GRAND TOTAL'}</span>
                            <span>PKR ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        
                        ${!isReturn ? `
                        <div class="summary-row" style="margin-top: 2mm;">
                            <span class="summary-label">Paid Amount</span>
                            <span class="summary-value">PKR ${record.paidAmount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        ${(record.total - record.paidAmount) > 0 ? `
                        <div class="summary-row" style="color: #e53e3e; font-weight: 800;">
                            <span class="summary-label">Balance Due</span>
                            <span class="summary-value">PKR ${(record.total - record.paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>` : ''}
                        ` : ''}
                    </div>
                </div>

                <div class="footer">
                    <div class="terms">
                        <strong>Terms & Conditions:</strong><br>
                        1. This is a computer-generated invoice.<br>
                        ${isReturn ? '2. This credit note is issued against the original invoice mentioned above.<br>3. Product must be in its original condition for refund.' : '2. Please keep this invoice for any future communications or returns.<br>3. Medicines once sold will be returned as per store policy.'}
                    </div>
                    <div class="qr-section">
                        <div style="text-align: right; font-size: 7pt; color: #718096;">
                            Digital Verification<br>
                            <strong>Scan to Authenticate</strong>
                        </div>
                        <div class="qr-code">
                            <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`INV:${invNo}|Store:${store?.name}|Total:${total}`)}" style="width: 100%; height: 100%;" />
                        </div>
                    </div>
                </div>
                <div style="text-align: center; margin-top: 10mm; font-size: 7pt; color: #cbd5e0;">
                    Powered by <strong>ShifaHub</strong> | Professional Pharmacy Management Solution
                </div>
            </div>
        </body>
    </html>
    `;
};

export const printStandardInvoice = (store, record, type = 'sale') => {
    if (!record) return;
    const html = generateStandardInvoiceHtml(store, record, type);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute'; iframe.style.width = '0px'; iframe.style.height = '0px'; iframe.style.border = 'none';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open(); doc.write(html); doc.close();
    iframe.contentWindow.focus();
    setTimeout(() => {
        iframe.contentWindow.print();
        setTimeout(() => document.body.removeChild(iframe), 1000);
    }, 500);
};
