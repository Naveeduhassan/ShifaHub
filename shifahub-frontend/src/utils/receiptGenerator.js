
import api from '../utils/axios';

/**
 * Generates HTML for either a Sale or a Return record.
 * Handles both models gracefully.
 */
export const generateReceiptHtml = (store, record, type = 'sale') => {
    if (!record) return '';

    const isReturn = type === 'return' || ['Refunded', 'Partially Returned'].includes(record.paymentStatus);
    const logoSrc = store?.logoUrl ? `${api.defaults.baseURL.replace('/api', '')}${store.logoUrl}` : '';

    // Normalize data for both Sale and Return models
    const invNo = type === 'return'
        ? `R-${record._id?.toString().slice(-6).toUpperCase()}`
        : `S-${record.invoiceNumber || record._id?.slice(-6).toUpperCase()}`;

    const date = new Date(record.createdAt || Date.now());

    // For Returns, we might have nested or flattened item structures
    const items = record.items || [];

    const subtotal = type === 'return'
        ? items.reduce((sum, item) => sum + (item.subtotal || (item.salePrice * item.quantity) || 0), 0)
        : (record.subtotal || 0);

    const total = type === 'return'
        ? (record.totalRefundAmount || record.calculatedRefundAmount || subtotal)
        : (record.total || 0);

    const discountLabel = type === 'return' && record.originalDiscountPercentage
        ? `Discount (${record.originalDiscountPercentage.toFixed(1)}%)`
        : record.discountPercentage ? `Discount (${record.discountPercentage.toFixed(1)}%)` : 'Discount';

    return `
    <html>
        <head>
            <title>Print Receipt</title>
            <style>
                @page { margin: 0; size: 80mm auto; }
                body {
                    margin: 0;
                    padding: 4mm;
                    background: white;
                    font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    font-size: 9pt;
                    color: black;
                    width: 72mm; /* Standard Thermal Width */
                }
                .text-center { text-align: center; }
                .bold { font-weight: bold; }
                .flex { display: flex; justify-content: space-between; }
                .border-b { border-bottom: 0.1mm solid #eee; margin: 1mm 0; }
                .dashed { border-bottom: 1px dashed black; margin: 2mm 0; }
                table { width: 100%; border-collapse: collapse; margin-top: 2mm; }
                th { text-align: left; border-bottom: 1px solid black; padding-bottom: 1mm; font-size: 8pt; }
                td { padding: 1mm 0; vertical-align: top; }
                .footer { text-align: center; margin-top: 4mm; font-size: 8pt; border-top: 0.2mm solid black; padding-top: 2mm; }
                .brand { font-size: 6pt; opacity: 0.5; margin-top: 1mm; }
            </style>
        </head>
        <body>
            <div class="text-center">
                ${store?.receiptSettings?.showLogo && logoSrc ? `<img src="${logoSrc}" style="width: 25mm; height: auto; max-height: 15mm; object-fit: contain; margin-bottom: 2mm;" />` : ''}
                <h2 style="font-size: 11pt; font-weight: 800; margin: 0;">${store?.name || 'SHIFA HUB PHARMACY'}</h2>
                <p style="font-size: 7.5pt; margin: 1mm 0;">${store?.address || ''}</p>
                <p style="font-size: 7.5pt; margin: 0;">Ph: ${store?.phone || ''}</p>
                ${store?.licenseNumber ? `<p style="font-size: 7pt; margin: 0; opacity: 0.7;">DL: ${store.licenseNumber}</p>` : ''}
                ${store?.gstNumber ? `<p style="font-size: 7pt; margin: 0; opacity: 0.7;">GST: ${store.gstNumber}</p>` : ''}
                ${store?.ntn ? `<p style="font-size: 7pt; margin: 0; opacity: 0.7;">NTN: ${store.ntn}</p>` : ''}
                <div class="dashed"></div>
                <h3 style="font-size: 9pt; font-weight: 800; margin: 1mm 0;">${isReturn ? '*** RETURN INVOICE ***' : '*** SALE INVOICE ***'}</h3>
            </div>

            <div style="font-size: 8pt; line-height: 1.4; margin-top: 2mm;">
                <div class="flex"><span>Inv No: ${invNo}</span> <span>Date: ${date.toLocaleDateString()}</span></div>
                <div class="flex"><span>Time: ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span> <span>Role: ${record.createdBy ? 'Staff' : 'Admin'}</span></div>
                <div class="border-b"></div>
                ${type === 'return' && record.originalInvoiceNumber ? `<div class="flex"><span>Orig Inv:</span> <span>${record.originalInvoiceNumber}</span></div>` : ''}
                <div class="flex"><b>Customer:</b> <span>${record.customerName || 'Guest'}</span></div>
                <div class="flex"><span>Served By:</span> <span style="font-size: 7.5pt;">${record.returnedByEmployeeId ? `${record.returnedByStaffName} (${record.returnedByEmployeeId})` : (record.salesmanEmployeeId || record.salesmanName || record.returnedByStaffName || 'Pharmacist')}</span></div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width: 50%;">Medicine</th>
                        <th style="text-align: center;">Qty</th>
                        <th style="text-align: right;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${items.map(item => `
                    <tr>
                        <td style="font-size: 7.5pt; padding-bottom: 2mm;">
                            <div class="bold">${item.name}</div>
                            <div style="font-size: 6.5pt; color: #444;">
                                B: ${item.batchNumber || 'N/A'} | Ex: ${item.expiry ? new Date(item.expiry).toLocaleDateString([], { month: '2-digit', year: '2-digit' }) : '--'}
                            </div>
                            ${(item.gstAmount > 0 || item.advanceTaxAmount > 0 || item.saleTaxAmount > 0) ? `
                            <div style="font-size: 6pt; opacity: 0.7;">
                                Tax: ${((item.gstAmount || 0) + (item.advanceTaxAmount || 0) + (item.saleTaxAmount || 0)).toFixed(1)} 
                                (G:${item.gstRate || 0}%, A:${item.advanceTaxRate || 0}%, S:${item.saleTaxRate || 0}%)
                            </div>` : ''}
                        </td>
                        <td style="text-align: center; font-size: 8pt;">${item.quantity}</td>
                        <td style="text-align: right; font-size: 8pt;">${(item.total || item.subtotal || (item.salePrice * item.quantity))?.toLocaleString()}</td>
                    </tr>`).join('')}
                </tbody>
            </table>

            <div style="border-top: 0.5mm solid black; margin-top: 2mm; padding-top: 1mm;">
                <div class="flex" style="font-size: 8pt; opacity: 0.8;">
                    <span>Sub Total:</span>
                    <span>${subtotal?.toLocaleString()}</span>
                </div>
                
                ${(record.discountAmount > 0 || record.originalDiscount > 0) ? `
                <div class="flex" style="font-size: 8pt; color: #d00;">
                    <span>${discountLabel}:</span>
                    <span>-${(record.discountAmount || record.originalDiscount)?.toLocaleString()}</span>
                </div>` : ''}

                ${(record.gstAmount > 0 || record.totalGstRefunded > 0) ? `<div class="flex" style="font-size: 7.5pt; opacity: 0.7;"><span>GST ${isReturn ? 'Recovered' : 'Total'}:</span><span>${(record.gstAmount || record.totalGstRefunded).toLocaleString()}</span></div>` : ((record.taxAmount > 0 || record.totalTaxRefunded > 0) ? `<div class="flex" style="font-size: 7.5pt; opacity: 0.7;"><span>GST (0%):</span><span>0.00</span></div>` : '')}
                ${(record.advanceTaxAmount > 0 || record.totalAdvanceTaxRefunded > 0) ? `<div class="flex" style="font-size: 7.5pt; opacity: 0.7;"><span>Adv Tax ${isReturn ? 'Rec' : 'Total'}:</span><span>${(record.advanceTaxAmount || record.totalAdvanceTaxRefunded).toLocaleString()}</span></div>` : ''}
                ${(record.saleTaxAmount > 0 || record.totalSaleTaxRefunded > 0) ? `<div class="flex" style="font-size: 7.5pt; opacity: 0.7;"><span>Sale Tax ${isReturn ? 'Rec' : 'Total'}:</span><span>${(record.saleTaxAmount || record.totalSaleTaxRefunded).toLocaleString()}</span></div>` : ''}
                ${((record.taxAmount > 0 || record.totalTaxRefunded > 0) && !(record.gstAmount || record.totalGstRefunded) && !(record.advanceTaxAmount || record.totalAdvanceTaxRefunded) && !(record.saleTaxAmount || record.totalSaleTaxRefunded)) ? `<div class="flex" style="font-size: 7.5pt; opacity: 0.7;"><span>Tax ${isReturn ? 'Recovery' : 'Total'}:</span><span>${(record.taxAmount || record.totalTaxRefunded).toLocaleString()}</span></div>` : ''}

                ${isReturn && (record.totalTaxRefunded > 0) ? `
                <div class="flex" style="font-size: 8pt; font-style: italic;">
                    <span>Tax Recovery:</span>
                    <span>+${(record.totalTaxRefunded)?.toLocaleString()}</span>
                </div>` : ''}

                <div class="flex" style="font-size: 10.5pt; font-weight: 800; border-top: 0.2mm solid #000; margin-top: 1mm; padding-top: 1mm;">
                    <span>${isReturn ? 'Refund Total:' : 'Grand Total:'}</span>
                    <span>PKR ${total?.toLocaleString()}</span>
                </div>

                ${!isReturn ? `
                <div class="flex" style="font-size: 8.5pt; margin-top: 1mm;">
                    <span>Paid:</span>
                    <span>${record.paidAmount?.toLocaleString()}</span>
                </div>
                ${(record.total - record.paidAmount) > 0 ? `
                <div class="flex" style="font-size: 9.5pt; font-weight: 800; color: #d00;">
                    <span>Balance Due:</span>
                    <span>PKR ${(record.total - record.paidAmount).toLocaleString()}</span>
                </div>` : ''}
                ` : ''}
            </div>

            <div class="footer">
                <p style="margin: 0; font-weight: 600;">${store?.receiptSettings?.footerMessage || 'Thank You for Your Trust'}</p>
                
                <!-- Advanced Verification QR Code -->
                <div style="margin-top: 3mm; display: flex; flex-direction: column; align-items: center;">
                    <div style="width: 20mm; height: 20mm; border: 1px solid #eee; padding: 1mm; background: white;">
                        <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`ID:${invNo}|Store:${store?.name}|Total:${total}`)}" style="width: 100%; height: 100%;" />
                    </div>
                    <span style="font-size: 6pt; margin-top: 1mm; opacity: 0.6;">Scan to Verify Invoice</span>
                </div>

                <div class="brand">Powered by ShifaHub Digital Systems</div>
            </div>
        </body>
    </html>
    `;
};

/**
 * Common printing utility
 */
export const printRecord = (store, record, type = 'sale') => {
    if (!record) return;

    const receiptHtml = generateReceiptHtml(store, record, type);

    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(receiptHtml);
    doc.close();

    iframe.contentWindow.focus();
    setTimeout(() => {
        iframe.contentWindow.print();
        setTimeout(() => document.body.removeChild(iframe), 1000);
    }, 500);
};
