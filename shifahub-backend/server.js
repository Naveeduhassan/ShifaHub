// server.js
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import rateLimit from 'express-rate-limit';
import { startSubscriptionCron } from './cron/subscriptionCheck.js';
import { startAnalyticsCron } from './cron/analyticsAlerts.js';
import { startBackupCron } from './cron/backup.js';
import { maintenanceCheck } from './middleware/maintenance.js';
import { start as startAlertsCron } from './cron/alerts.js';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth.js';
import superAdminRoutes from './routes/superAdmin.js';
import legalRoutes from './routes/legal.js';
import storeRoutes from './routes/store.js';
import medicineRoutes from './routes/medicine.js';
import supplierRoutes from './routes/supplier.js';
import customerRoutes from './routes/customer.js';
import saleRoutes from './routes/sale.js';
import notificationRoutes from './routes/notification.js';
import staffRoutes from './routes/staff.js';
import reportRoutes from './routes/report.js';
import subscriptionRoutes from './routes/subscription.js';
import paymentRoutes from './routes/payment.js';
import analyticsRoutes from './routes/analytics.js';
import inventoryReportRoutes from './routes/inventoryReport.js';
import expenseRoutes from './routes/expense.js';
import ledgerRoutes from './routes/ledger.js';
import backupRoutes from './routes/backup.js';
import logoUploadRoutes from './routes/logoUpload.js';
import returnRoutes from './routes/return.js';
import auditRoutes from './routes/audit.js';
import financialReportRoutes from './routes/financialReport.js';
import staffReportRoutes from './routes/staffReport.js';
import path from 'path';

// Initialize Express app
const app = express();

// Security: Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "http://localhost:5000", "https://shifahub.pk", "https://app.shifahub.pk"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS: Allow trusted origins
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'https://shifahub.pk',
      'https://app.shifahub.pk'
    ],
    credentials: true,
  })
);

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const retryAfter = Math.ceil(req.rateLimit.resetTime / 1000 - Date.now() / 1000);
    const minutes = Math.ceil(retryAfter / 60);
    res.status(429).json({
      success: false,
      msg: 'Too many requests. Please slow down.',
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `You have exceeded the ${req.rateLimit.limit} requests limit. Please try again in ${minutes} minute${minutes > 1 ? 's' : ''}.`,
        retryAfter: retryAfter,
        resetTime: new Date(req.rateLimit.resetTime).toISOString()
      }
    });
  },
});

app.use('/api/', limiter);
app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/store', logoUploadRoutes);
app.use('/api/medicine', medicineRoutes);
app.use('/api/supplier', supplierRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/sale', saleRoutes);
app.use('/api/return', returnRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/report', reportRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/inventory-report', inventoryReportRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/backups', backupRoutes);
app.use('/api/financial-report', financialReportRoutes);
app.use('/api/staff-report', staffReportRoutes);

// Static Uploads
const __dirname = path.resolve();
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    name: 'ShifaHub Backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    dbState: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// handlers
app.use((req, res) => {
  res.status(404).json({
    success: false,
    msg: 'Route not found',
    path: req.originalUrl,
    method: req.method,
  });
});

app.use((err, req, res, next) => {
  console.error('❌ Global Error:', err.stack || err.message);
  res.status(500).json({
    success: false,
    msg: 'Something went wrong on the server.',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Database connection & Server Start
import mongoose from 'mongoose';
const startServer = async () => {
  try {
    await connectDB();

    // Start background tasks only after DB is live
    startSubscriptionCron();
    startAnalyticsCron();
    startBackupCron();
    startAlertsCron();

    const PORT = process.env.PORT || 5000;
    const serverInstance = app.listen(PORT, () => {
      console.log(`🚀 ShifaHub Backend running on port ${PORT}`);
      console.log(`🌐 API Base URL: http://localhost:${PORT}/api`);
    });

    process.on('SIGTERM', () => {
      console.log('👋 SIGTERM received. Shutting down gracefully...');
      serverInstance.close(() => {
        console.log('💥 Server closed.');
        process.exit(0);
      });
    });

  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();

export default app;