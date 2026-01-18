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

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth.js';
import superAdminRoutes from './routes/superAdmin.js';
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
import expenseRoutes from './routes/expense.js';
import ledgerRoutes from './routes/ledger.js';
import backupRoutes from './routes/backup.js';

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
    crossOriginResourcePolicy: { policy: "cross-origin" }, // ✅ Fix ERR_BLOCKED_BY_RESPONSE for images
  })
);

// CORS: Allow trusted origins
app.use(
  cors({
    origin: [
      'http://localhost:5173', // Vite
      'https://shifahub.pk',   // Public website
      'https://app.shifahub.pk' // Main app
    ],
    credentials: true,
  })
);

// Rate Limiting - Professional Implementation
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers

  // Professional error handler
  handler: (req, res) => {
    const retryAfter = Math.ceil(req.rateLimit.resetTime / 1000 - Date.now() / 1000);
    const minutes = Math.ceil(retryAfter / 60);

    res.status(429).json({
      success: false,
      msg: 'Too many requests. Please slow down.',
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `You have exceeded the ${req.rateLimit.limit} requests limit. Please try again in ${minutes} minute${minutes > 1 ? 's' : ''}.`,
        retryAfter: retryAfter, // seconds
        limit: req.rateLimit.limit,
        remaining: req.rateLimit.remaining,
        resetTime: new Date(req.rateLimit.resetTime).toISOString()
      }
    });
  },

  // Skip successful requests from rate limiting (optional - more lenient)
  skipSuccessfulRequests: false,

  // Skip failed requests (don't count 4xx/5xx responses)
  skipFailedRequests: false,
});

app.use('/api/', limiter);


// Logging
app.use(morgan('dev'));

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// Database connection
connectDB();

// Start cron jobs
startSubscriptionCron();
startAnalyticsCron();
startBackupCron();

// Import and start alerts cron (make sure alerts.js exports a `start` function)
import { start as startAlertsCron } from './cron/alerts.js';
startAlertsCron();

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/store', storeRoutes);
import logoUploadRoutes from './routes/logoUpload.js';
app.use('/api/store', logoUploadRoutes);
app.use('/api/medicine', medicineRoutes);
app.use('/api/supplier', supplierRoutes);
app.use('/api/customer', customerRoutes);
import returnRoutes from './routes/return.js';

// ... (existing codes)

app.use('/api/sale', saleRoutes);
app.use('/api/return', returnRoutes); // ✅ Register Return Routes
app.use('/api/notifications', notificationRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/report', reportRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/expenses', expenseRoutes);
import auditRoutes from './routes/audit.js';

// ... 
app.use('/api/ledger', ledgerRoutes);
app.use('/api/audit', auditRoutes); // ✅ Register Audit Routes
app.use('/api/backups', backupRoutes); // ✅ Register Backup Routes

// ✅ Serve Static Uploads
import path from 'path';
const __dirname = path.resolve();
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    name: 'ShifaHub Backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// ========== 404 Handler (MUST BE LAST) ==========
app.use((req, res) => {
  res.status(404).json({
    success: false,
    msg: 'Route not found',
    path: req.originalUrl,
    method: req.method,
  });
});

// ========== Global Error Handler ==========
app.use((err, req, res, next) => {
  console.error('❌ Global Error:', err.stack || err.message);
  res.status(500).json({
    success: false,
    msg: 'Something went wrong on the server.',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Start server
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 ShifaHub Backend running on port ${PORT}`);
  console.log(`🌐 API Base URL: http://localhost:${PORT}/api`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('💥 Server closed.');
    process.exit(0);
  });
});

export default server;