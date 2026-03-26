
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
                    font-family: 'Inter', -apple-system, sans-serif;
                    color: #1a202c;
                    margin: 0;
                    padding: 0;
                    font-size: 10pt;
                    line-height: 1.6;
                }
                .container { max-width: 100%; margin: 0 auto; }
                .header { display: flex; justify-content: space-between; border-bottom: 0.5mm solid #1a202c; padding-bottom: 8mm; margin-bottom: 10mm; }
                .store-info h1 { margin: 0; font-size: 26pt; font-weight: 900; color: #1a202c; letter-spacing: -0.04em; }
                .store-details { font-size: 9.5pt; color: #4a5568; margin-top: 3mm; font-weight: 500; }
                .invoice-meta { text-align: right; }
                .invoice-title { font-size: 24pt; font-weight: 900; color: #1a202c; text-transform: uppercase; margin: 0; letter-spacing: 0.05em; }
                .meta-grid { display: grid; grid-template-columns: auto auto; gap: 2mm 8mm; margin-top: 6mm; text-align: left; }
                .meta-label { font-weight: 700; color: #a0aec0; text-transform: uppercase; font-size: 8pt; letter-spacing: 0.1em; }
                .meta-value { font-weight: 800; color: #1a202c; }
                
                .customer-section { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 15mm; margin-bottom: 12mm; }
                .section-title { font-size: 8.5pt; font-weight: 900; color: #4a5568; text-transform: uppercase; margin-bottom: 3mm; border-bottom: 0.2mm solid #e2e8f0; padding-bottom: 1.5mm; letter-spacing: 0.1em; }
                .info-name { font-size: 12pt; font-weight: 900; color: #1a202c; margin-bottom: 1mm; }
                .info-detail { font-size: 9.5pt; color: #4a5568; font-weight: 500; }

                table { width: 100%; border-collapse: collapse; margin-bottom: 12mm; }
                th { background: #f8fafc; text-align: left; padding: 4mm 3mm; font-size: 8.5pt; font-weight: 900; color: #1a202c; text-transform: uppercase; border-bottom: 0.5mm solid #1a202c; letter-spacing: 0.05em; }
                td { padding: 4mm 3mm; border-bottom: 0.1mm solid #edf2f7; vertical-align: top; }
                .item-name { font-weight: 800; color: #1a202c; font-size: 10.5pt; }
                .item-meta { font-size: 8.5pt; color: #718096; margin-top: 1.5mm; font-weight: 500; }

                .summary-container { display: flex; justify-content: flex-end; }
                .summary-table { width: 90mm; }
                .summary-row { display: flex; justify-content: space-between; padding: 2.5mm 0; border-bottom: 0.1mm solid #f1f5f9; }
                .summary-label { color: #4a5568; font-weight: 600; font-size: 9.5pt; }
                .summary-value { font-weight: 800; color: #1a202c; font-size: 10pt; }
                .grand-total { border: 0.5mm solid #1a202c; color: #1a202c; padding: 5mm; margin-top: 6mm; display: flex; justify-content: space-between; font-size: 16pt; font-weight: 900; background: #f8fafc; }

                .footer { margin-top: 25mm; border-top: 0.5mm solid #e2e8f0; padding-top: 8mm; display: flex; justify-content: space-between; align-items: flex-start; }
                .qr-section { display: flex; items-center; gap: 6mm; }
                .qr-code { width: 28mm; height: 28mm; border: 0.1mm solid #e2e8f0; padding: 1.5mm; background: #fff; }
                .terms { font-size: 8.5pt; color: #718096; max-width: 65%; line-height: 1.7; }
                .badge { display: inline-block; padding: 1.5mm 3mm; border-radius: 1mm; font-size: 7.5pt; font-weight: 900; text-transform: uppercase; border: 0.2mm solid #1a202c; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <div class="store-info">
                        ${logoSrc ? `<img src="${logoSrc}" style="height: 12mm; margin-bottom: 4mm; filter: grayscale(100%);" />` : ''}
                        <h1>${store?.name?.toUpperCase() || 'SHIFAHUB'}</h1>
                        <div class="store-details">
                            ${store?.address || ''}<br>
                            TEL: ${store?.phone || ''} &bull; EMAIL: ${store?.email?.toUpperCase() || ''}<br>
                            ${store?.licenseNumber ? `DRUG LICENSE: ${store.licenseNumber}` : ''}
                            ${store?.gstNumber ? ` &bull; GSTIN: ${store.gstNumber}` : ''}
                        </div>
                    </div>
                    <div class="invoice-meta">
                        <h2 class="invoice-title">${isReturn ? 'CREDIT NOTE' : 'TAX INVOICE'}</h2>
                        <div class="meta-grid">
                            <span class="meta-label">INV NO</span><span class="meta-value">${invNo}</span>
                            <span class="meta-label">DATE</span><span class="meta-value">${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}</span>
                            <span class="meta-label">STATUS</span><span class="meta-value">${record.paymentStatus?.toUpperCase() || 'COMPLETED'}</span>
                        </div>
                    </div>
                </div>

                <div class="customer-section">
                    <div>
                        <div class="section-title">BILL TO</div>
                        <div class="info-name">${record.customerName?.toUpperCase() || 'GUEST CUSTOMER'}</div>
                        <div class="info-detail">
                            ${record.customerPhone ? `PH: ${record.customerPhone}<br>` : ''}
                            ${record.customerEmail ? `EMAIL: ${record.customerEmail}<br>` : ''}
                            ${record.customerId ? `ACCOUNT ID: ${record.customerId.toString().slice(-6).toUpperCase()}` : ''}
                        </div>
                    </div>
                    <div>
                        <div class="section-title">BILLING DETAILS</div>
                        <div class="meta-grid" style="margin-top: 0;">
                            <span class="meta-label">PHARMACIST</span><span class="meta-value">${record.salesmanName?.toUpperCase() || 'OFFICIAL'}</span>
                            <span class="meta-label">METHOD</span><span class="meta-value">${record.paymentMethod?.toUpperCase() || 'CASH'}</span>
                        </div>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th style="width: 45%;">DESCRIPTION</th>
                            <th style="text-align: center;">QTY</th>
                            <th style="text-align: right;">UNIT PRICE</th>
                            <th style="text-align: right;">TAX</th>
                            <th style="text-align: right;">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                        <tr>
                            <td>
                                <div class="item-name">${item.name?.toUpperCase()}</div>
                                <div class="item-meta">
                                    BATCH: ${item.batchNumber} | EXPIRY: ${item.expiry ? new Date(item.expiry).toLocaleDateString([], { month: '2-digit', year: '2-digit' }) : '--'}
                                </div>
                            </td>
                            <td style="text-align: center; font-weight: 700;">${item.quantity}</td>
                            <td style="text-align: right;">${(item.salePrice || item.unitPrice)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td style="text-align: right; color: #718096; font-size: 9pt;">
                                ${(item.taxAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </td>
                            <td style="text-align: right; font-weight: 900;">${(item.total || item.subtotal || (item.salePrice * item.quantity))?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        </tr>`).join('')}
                    </tbody>
                </table>

                <div class="summary-container">
                    <div class="summary-table">
                        <div class="summary-row">
                            <span class="summary-label">SUBTOTAL</span>
                            <span class="summary-value">${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        ${(record.discountAmount > 0 || record.originalDiscount > 0) ? `
                        <div class="summary-row">
                            <span class="summary-label">DISCOUNT</span>
                            <span class="summary-value" style="color: #1a202c;">- ${(record.discountAmount || record.originalDiscount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>` : ''}
                        
                        <div class="summary-row">
                            <span class="summary-label">TAX TOTAL</span>
                            <span class="summary-value">${(record.taxAmount || record.totalTaxRefunded || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        
                        <div class="grand-total">
                            <span>${isReturn ? 'NET REFUND' : 'GRAND TOTAL'}</span>
                            <span>PKR ${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        
                        ${!isReturn ? `
                        <div class="summary-row" style="margin-top: 4mm;">
                            <span class="summary-label">AMOUNT PAID</span>
                            <span class="summary-value">${record.paidAmount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>
                        ${(record.total - record.paidAmount) > 0 ? `
                        <div class="summary-row" style="border: 0.2mm solid #1a202c; padding-left: 2mm; padding-right: 2mm; background: #fff1f2;">
                            <span class="summary-label" style="font-weight: 900;">BALANCE DUE</span>
                            <span class="summary-value" style="color: #be123c;">PKR ${(record.total - record.paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        </div>` : ''}
                        ` : ''}
                    </div>
                </div>

                <div class="footer">
                    <div class="terms">
                        <strong>TERMS & CONDITIONS</strong><br>
                        1. This is a computer-authenticated invoice produced by ShifaHub Digital Systems.<br>
                        ${isReturn ? '2. This credit note is valid only for the items listed above.<br>3. Original packaging must be intact for validation.' : '2. Please retain this invoice for any insurance claims or future reference.<br>3. Returns are subject to the official pharmaceutical regulatory guidelines.'}
                    </div>
                    <div class="qr-section">
                        <div style="text-align: right; font-size: 8pt; color: #4a5568;">
                            AUTHENTICATE<br>
                            <strong>SCAN QR CODE</strong>
                        </div>
                        <div class="qr-code">
                            <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`INV:${invNo}|Store:${store?.name}|Total:${total}`)}" style="width: 100%; height: 100%; filter: contrast(120%) grayscale(100%);" />
                        </div>
                    </div>
                </div>
                <div style="text-align: center; margin-top: 10mm; font-size: 8pt; color: #a0aec0; letter-spacing: 0.1em;">
                    POWERED BY <strong>SHIFAHUB</strong> ELECTRONIC HEALTH RECORDS
                </div>
                <div style="text-align: center; margin-top: 2mm; font-size: 6.5pt; color: #cbd5e1; text-transform: uppercase; letter-spacing: 0.05em;">
                    Software By : NH TechLabs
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
