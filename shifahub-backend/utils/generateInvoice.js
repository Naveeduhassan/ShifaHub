// utils/generateInvoice.js
import PDFDocument from 'pdfkit';

/**
 * Generates a ShifaHub invoice as a Buffer (for API download)
 * @param {Object} sale - Sale document (with populated items)
 * @param {Object} store - Store document
 * @param {string} language - 'ur' or 'en'
 * @returns {Promise<Buffer>}
 */
export const generateInvoicePDF = (sale, store, language = 'ur') => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // === HEADER ===
    doc.fontSize(20).fillColor('#1e40af').text('ShifaHub', { align: 'center' });
    doc.fontSize(10).fillColor('#0e7490').text('Medical Store Management System', { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(12).text(store.name, { align: 'center' });
    if (store.address) doc.text(store.address, { align: 'center' });
    doc.text(`Phone: ${store.phone}`, { align: 'center' });
    doc.moveDown(1);

    // === INVOICE TITLE ===
    const invoiceTitle = language === 'ur' ? 'انوائس' : 'INVOICE';
    doc.fontSize(16).text(invoiceTitle, { align: 'center' });
    doc.moveDown(0.5);

    // Invoice Number & Date
    const invoiceNumber = `INV-${sale._id.toString().slice(-8).toUpperCase()}`;
    const dateStr = new Date(sale.createdAt).toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-PK');
    doc.fontSize(10);
    doc.text(`${language === 'ur' ? 'نمبر:' : 'Invoice #'} ${invoiceNumber}`, { continued: true });
    doc.text(`${language === 'ur' ? 'تاریخ:' : 'Date:'} ${dateStr}`, { align: 'right' });
    doc.moveDown(1);

    // === CUSTOMER ===
    const customerLabel = language === 'ur' ? 'کسٹمر:' : 'Customer:';
    const customerName = sale.customerName || (sale.customerId?.name) || (language === 'ur' ? 'واکن ان' : 'Walk-in Customer');
    doc.fontSize(11).text(`${customerLabel} ${customerName}`);
    if (sale.customerPhone) {
      doc.text(`${language === 'ur' ? 'فون:' : 'Phone:'} ${sale.customerPhone}`);
    }
    doc.moveDown(1);

    // === ITEMS TABLE ===
    const tableTop = doc.y;
    const yStart = tableTop + 20;
    let y = yStart;

    // Table Header
    doc.fontSize(10).fillColor('#1e40af');
    doc.text(language === 'ur' ? 'دوا' : 'Medicine', 50, tableTop);
    doc.text(language === 'ur' ? 'بیچ' : 'Batch', 200, tableTop);
    doc.text(language === 'ur' ? 'مقدار' : 'Qty', 300, tableTop, { width: 50, align: 'center' });
    doc.text(language === 'ur' ? 'قیمت' : 'Price', 360, tableTop, { width: 80, align: 'right' });
    doc.text(language === 'ur' ? 'کل' : 'Total', 470, tableTop, { width: 80, align: 'right' });

    doc.moveTo(50, tableTop + 12).lineTo(550, tableTop + 12).stroke();

    // Table Rows
    doc.fontSize(9).fillColor('#000');
    sale.items.forEach((item) => {
      doc.text(item.name || '-', 50, y, { width: 140 });
      doc.text(item.batchNumber || '-', 200, y, { width: 90 });
      doc.text(item.quantity.toString(), 300, y, { width: 50, align: 'center' });
      doc.text(item.salePrice.toFixed(2), 360, y, { width: 80, align: 'right' });
      doc.text((item.salePrice * item.quantity).toFixed(2), 470, y, { width: 80, align: 'right' });
      y += 20;
    });

    // Totals
    y += 10;
    doc.moveTo(350, y).lineTo(550, y).stroke();
    y += 15;

    doc.fontSize(10).text(`${language === 'ur' ? 'کل:' : 'Total:'}`, 360, y, { width: 100, align: 'right' });
    doc.text(sale.total.toFixed(2), 470, y, { width: 80, align: 'right' });
    y += 20;

    doc.text(`${language === 'ur' ? 'ادائیگی:' : 'Paid:'}`, 360, y, { width: 100, align: 'right' });
    doc.text(sale.paidAmount.toFixed(2), 470, y, { width: 80, align: 'right' });
    y += 20;

    if (sale.changeDue > 0) {
      doc.text(`${language === 'ur' ? 'واپسی:' : 'Change:'}`, 360, y, { width: 100, align: 'right' });
      doc.text(sale.changeDue.toFixed(2), 470, y, { width: 80, align: 'right' });
      y += 20;
    }

    // Footer
    y += 20;
    doc.fontSize(9).fillColor('#64748b');
    const thankYou = language === 'ur'
      ? 'آپ کا شکریہ! دوبارہ تشریف لائیں۔'
      : 'Thank you! Please visit again.';
    doc.text(thankYou, 50, y, { width: 500, align: 'center' });

    doc.end();
  });
};