// controllers/saleController.js
import Sale from '../models/Sale.js';
import Medicine from '../models/Medicine.js';
import Notification from '../models/Notification.js';
import { createNotification } from '../services/notificationService.js';
import Customer from '../models/Customer.js';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import Store from '../models/Store.js';

// ✅ Create Sale
export const createSale = async (req, res) => {
  const { customerName, customerPhone, customerId, items, paidAmount, paymentMethod = 'cash', discount = 0, paymentStatus = 'Paid' } = req.body;
  const { storeId, id: userId } = req.user;

  try {
    // Fetch store for name and language (used for notifications)
    const store = await Store.findById(storeId);
    const isRtl = store?.language === 'ur';

    // Validation
    if (!items?.length) return res.status(400).json({ msg: 'Items required' });
    if (paidAmount === undefined || paidAmount < 0) return res.status(400).json({ msg: 'Valid paid amount required' });

    let subtotal = 0;
    const processedItems = [];

    for (const item of items) {
      if (!item.medicineId || !item.quantity) return res.status(400).json({ msg: 'Invalid item' });

      // Find by ID and storeId for security
      const medicine = await Medicine.findOne({ _id: item.medicineId, storeId });

      // Better error handling for missing medicine
      if (!medicine) {
        console.error(`Medicine not found: ${item.medicineId}`);
        return res.status(400).json({ msg: `Medicine not found (ID: ${item.medicineId})` });
      }

      const availableStock = medicine.stock;
      if (availableStock < item.quantity) {
        return res.status(400).json({ msg: `Insufficient stock for ${medicine.name} (Available: ${availableStock})` });
      }

      medicine.stock -= item.quantity;
      await medicine.save();

      const total = medicine.salePrice * item.quantity;
      subtotal += total;
      processedItems.push({
        medicineId: medicine._id,
        name: medicine.name,
        batchNumber: medicine.batchNumber,
        salePrice: medicine.salePrice,
        quantity: item.quantity,
        total
      });

      // Low stock alert (and out-of-stock)
      const LOW_STOCK_THRESHOLD = 15;
      if (medicine.stock <= LOW_STOCK_THRESHOLD) {
        const existing = await Notification.findOne({
          storeId,
          type: 'low-stock',
          read: false,
          message: new RegExp(medicine.name, 'i')
        });

        if (!existing) {
          try {
            await createNotification({
              storeId,
              recipientId: store?.ownerId,
              type: 'low-stock',
              title: isRtl ? 'اسٹاک کم ہے' : 'Low Stock Alert',
              message: isRtl
                ? `${medicine.name} کا اسٹاک ختم ہونے والا ہے (باقی: ${medicine.stock})`
                : `${medicine.name} is running low (Remaining: ${medicine.stock})`,
              actionUrl: '/dashboard/medicines',
              severity: 'warning'
            });
          } catch (notifyErr) {
            console.error('Notification creation failed:', notifyErr.message);
          }
        }
      }

      // Out of stock alert when stock reaches zero
      if (medicine.stock === 0) {
        const existingOut = await Notification.findOne({
          storeId,
          type: 'out-of-stock',
          read: false,
          message: new RegExp(medicine.name, 'i')
        });

        if (!existingOut) {
          try {
            await createNotification({
              storeId,
              recipientId: store?.ownerId,
              type: 'out-of-stock',
              title: isRtl ? 'اسٹاک ختم' : 'Out of Stock',
              message: isRtl
                ? `${medicine.name} کا اسٹاک ختم ہو گیا ہے۔`
                : `${medicine.name} is out of stock.`,
              actionUrl: '/dashboard/medicines',
              severity: 'error'
            });
          } catch (notifyErr) {
            console.error('Out of stock notification failed:', notifyErr.message);
          }
        }
      }
    }

    const total = Math.max(0, subtotal - (parseFloat(discount) || 0));
    const changeDue = Math.max(0, paidAmount - total);

    // First save without invoiceNumber
    const sale = new Sale({
      storeId,
      customerName: customerName || 'Guest',
      customerPhone,
      items: processedItems,
      subtotal,
      total,
      paidAmount,
      changeDue,
      paymentMethod,
      discount, // Added discount
      paymentStatus, // Added paymentStatus
      isSynced: true,
      customerId: customerId || null,
      createdBy: userId
    });

    // Generate invoiceNumber before first save
    sale.invoiceNumber = `INV-${sale._id.toString().slice(-8).toUpperCase()}`;
    await sale.save();

    // Update Customer stats if customerId exists
    if (customerId) {
      try {
        const historyEntries = processedItems.map(item => ({
          name: item.name,
          quantity: item.quantity,
          date: new Date(),
          price: item.salePrice,
          invoiceNumber: sale.invoiceNumber
        }));

        // Calculate actual paid (excluding change)
        const actualPaid = Math.min(total, paidAmount);
        const remainingDue = Math.max(0, total - actualPaid);

        await Customer.findByIdAndUpdate(customerId, {
          $inc: {
            totalPurchases: subtotal,
            paidAmount: actualPaid,
            outstandingBalance: remainingDue,
            discount: parseFloat(discount) || 0
          },
          $set: { lastPurchaseDate: new Date() },
          $push: { medicineHistory: { $each: historyEntries } }
        });
      } catch (custErr) {
        console.error('Failed to update customer stats:', custErr.message);
      }
    }

    res.status(201).json({
      msg: 'Sale created',
      sale // Return FULL sale object so frontend has 'items'
    });
  } catch (err) {
    console.error('Sale Error:', err.message);
    res.status(500).json({ msg: 'Server error' });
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
    doc.moveDown(1);

    // Customer
    doc.text(`Customer: ${sale.customerName || 'Guest'}`);
    if (sale.customerPhone) doc.text(`Phone: ${sale.customerPhone}`);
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

    // Totals
    y += 10;
    doc.moveTo(350, y).lineTo(550, y).stroke();
    y += 15;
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

    doc.text('Thank you!', 50, 750, { width: 500, align: 'center' });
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
        await medicine.save();

        const total = medicine.salePrice * item.quantity;
        subtotal += total;
        processedItems.push({ ...item, total });
      }

      const total = subtotal;
      const changeDue = Math.max(0, rest.paidAmount - total);

      const sale = new Sale({
        ...rest,
        storeId: req.user.storeId,
        items: processedItems,
        subtotal,
        total,
        changeDue,
        isSynced: true,
        offlineId,
        createdBy: req.user.id
      });

      sale.invoiceNumber = `INV-${sale._id.toString().slice(-8).toUpperCase()}`;
      await sale.save();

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

          const actualPaid = Math.min(total, rest.paidAmount || 0);
          const remainingDue = Math.max(0, total - actualPaid);

          await Customer.findByIdAndUpdate(rest.customerId, {
            $inc: {
              totalPurchases: subtotal,
              paidAmount: actualPaid,
              outstandingBalance: remainingDue,
              discount: parseFloat(rest.discount) || 0
            },
            $set: { lastPurchaseDate: new Date() },
            $push: { medicineHistory: { $each: historyEntries } }
          });
        } catch (custErr) {
          console.error('Failed to update customer stats in sync:', custErr.message);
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