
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
                    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: 9pt;
                    color: #1a202c;
                    width: 72mm;
                }
                .text-center { text-align: center; }
                .bold { font-weight: 700; }
                .flex { display: flex; justify-content: space-between; }
                .border-subtle { border-bottom: 0.1mm solid #edf2f7; margin: 1.5mm 0; }
                .separator { border-bottom: 0.2mm solid #1a202c; margin: 3mm 0; }
                table { width: 100%; border-collapse: collapse; margin-top: 2mm; }
                th { text-align: left; border-bottom: 0.3mm solid #1a202c; padding-bottom: 1.5mm; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.05em; }
                td { padding: 1.5mm 0; vertical-align: top; border-bottom: 0.1mm solid #f7fafc; }
                .footer { text-align: center; margin-top: 6mm; font-size: 8pt; border-top: 0.3mm solid #1a202c; padding-top: 3mm; color: #4a5568; }
                .brand { font-size: 6.5pt; opacity: 0.4; margin-top: 2mm; font-weight: 500; }
                .brand-developer { font-size: 5.5pt; opacity: 0.3; margin-top: 1mm; font-weight: 400; text-transform: uppercase; letter-spacing: 0.05em; }
                .meta-text { font-size: 7.5pt; color: #718096; }
            </style>
        </head>
        <body>
            <div class="text-center">
                ${store?.receiptSettings?.showLogo && logoSrc ? `<img src="${logoSrc}" style="width: 22mm; height: auto; max-height: 12mm; object-fit: contain; margin-bottom: 3mm; filter: grayscale(100%);" />` : ''}
                <h2 style="font-size: 12pt; font-weight: 900; margin: 0; letter-spacing: -0.02em;">${store?.name?.toUpperCase() || 'SHIFA HUB'}</h2>
                <p class="meta-text" style="margin: 1.5mm 0;">${store?.address || ''}</p>
                <p class="meta-text" style="margin: 0;">Ph: ${store?.phone || ''}</p>
                <div style="margin-top: 1mm; display: flex; justify-content: center; gap: 3mm;">
                    ${store?.licenseNumber ? `<span class="meta-text" style="font-size: 6.5pt;">DL: ${store.licenseNumber}</span>` : ''}
                    ${store?.gstNumber ? `<span class="meta-text" style="font-size: 6.5pt;">GST: ${store.gstNumber}</span>` : ''}
                </div>
                <div class="separator"></div>
                <h3 style="font-size: 9pt; font-weight: 800; margin: 1mm 0; letter-spacing: 0.1em;">${isReturn ? 'RETURN INVOICE' : 'SALE INVOICE'}</h3>
            </div>

            <div style="font-size: 8pt; line-height: 1.5; margin-top: 3mm;">
                <div class="flex"><span>INV NO: <span class="bold">${invNo}</span></span> <span>DATE: ${date.toLocaleDateString()}</span></div>
                <div class="flex"><span>TIME: ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span> <span>CUST: ${record.customerName || 'GUEST'}</span></div>
                <div class="border-subtle"></div>
                ${type === 'return' && record.originalInvoiceNumber ? `<div class="flex"><span>ORIG INV:</span> <span>${record.originalInvoiceNumber}</span></div>` : ''}
                <div class="flex"><span>SERVED BY:</span> <span style="font-size: 7.5pt;">${record.returnedByEmployeeId ? `${record.returnedByStaffName}` : (record.salesmanName || 'PHARMACIST')}</span></div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width: 55%;">ITEM</th>
                        <th style="text-align: center; width: 15%;">QTY</th>
                        <th style="text-align: right; width: 30%;">TOTAL</th>
                    </tr>
                </thead>
                <tbody>
                    ${items.map(item => `
                    <tr>
                        <td style="padding-bottom: 2mm;">
                            <div class="bold" style="font-size: 8.5pt;">${item.name}</div>
                            <div style="font-size: 6.5pt; color: #718096; margin-top: 0.5mm;">
                                BATCH: ${item.batchNumber || 'N/A'} | EXP: ${item.expiry ? new Date(item.expiry).toLocaleDateString([], { month: '2-digit', year: '2-digit' }) : '--'}
                            </div>
                        </td>
                        <td style="text-align: center; font-size: 8.5pt; font-weight: 600;">${item.quantity}</td>
                        <td style="text-align: right; font-size: 8.5pt; font-weight: 700;">${(item.total || item.subtotal || (item.salePrice * item.quantity))?.toLocaleString()}</td>
                    </tr>`).join('')}
                </tbody>
            </table>

            <div style="margin-top: 4mm; border-top: 0.2mm solid #1a202c; padding-top: 2mm;">
                <div class="flex" style="font-size: 8pt; color: #4a5568;">
                    <span>SUBTOTAL</span>
                    <span>${subtotal?.toLocaleString()}</span>
                </div>
                
                ${(record.discountAmount > 0 || record.originalDiscount > 0) ? `
                <div class="flex" style="font-size: 8pt; font-weight: 600;">
                    <span>${discountLabel.toUpperCase()}</span>
                    <span>-${(record.discountAmount || record.originalDiscount)?.toLocaleString()}</span>
                </div>` : ''}

                ${(record.taxAmount > 0 || record.totalTaxRefunded > 0) ? `
                <div class="flex" style="font-size: 7.5pt; color: #718096; margin-top: 1mm;">
                    <span>TOTAL TAX ${isReturn ? '(REV)' : ''}</span>
                    <span>${(record.taxAmount || record.totalTaxRefunded).toLocaleString()}</span>
                </div>` : ''}

                <div class="flex" style="font-size: 11pt; font-weight: 900; border-top: 0.2mm solid #1a202c; margin-top: 2mm; padding-top: 2mm;">
                    <span>${isReturn ? 'REFUND:' : 'TOTAL:'}</span>
                    <span>PKR ${total?.toLocaleString()}</span>
                </div>

                ${!isReturn ? `
                <div class="flex" style="font-size: 8.5pt; margin-top: 1.5mm; color: #4a5568;">
                    <span>PAID</span>
                    <span class="bold">${record.paidAmount?.toLocaleString()}</span>
                </div>
                ${(record.total - record.paidAmount) > 0 ? `
                <div class="flex" style="font-size: 9pt; font-weight: 900; color: #1a202c; margin-top: 1mm; padding: 1mm 0; border: 0.1mm solid #1a202c; border-left: none; border-right: none;">
                    <span>BALANCE DUE</span>
                    <span>PKR ${(record.total - record.paidAmount).toLocaleString()}</span>
                </div>` : ''}
                ` : ''}
            </div>

            <div class="footer">
                <p style="margin: 0; font-weight: 700; letter-spacing: 0.05em; color: #1a202c;">${store?.receiptSettings?.footerMessage || 'THANK YOU FOR YOUR TRUST'}</p>
                
                <div style="margin-top: 4mm; display: flex; flex-direction: column; align-items: center;">
                    <div style="width: 18mm; height: 18mm; padding: 1mm; background: white; border: 0.1mm solid #edf2f7;">
                        <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`ID:${invNo}|Store:${store?.name}|Total:${total}`)}" style="width: 100%; height: 100%; filter: contrast(150%) grayscale(100%);" />
                    </div>
                </div>

                <div class="brand">POWERED BY SHIFAHUB DIGITAL SYSTEMS</div>
                <div class="brand-developer">Software By : NH TechLabs</div>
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
