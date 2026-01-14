import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      // Common
      shifa: 'Shifa',
      hub: 'Hub',
      save: 'Save',
      cancel: 'Cancel',
      logout: 'Logout',
      settings: 'Settings',
      search: 'Search',
      actions: 'Actions',
      edit: 'Edit',
      delete: 'Delete',
      expense: 'Expense',
      previous: 'Previous',
      next: 'Next',
      export: 'Export',
      status: 'Status',
      loading: 'Loading...',
      noData: 'No data found',
      back: 'Back',
      manageStore: 'Manage Store',
      auditLogs: 'Audit Logs',

      // Nav/Sidebar
      dashboard: 'Dashboard',
      medicines: 'Medicines',
      sales: 'Sales',
      suppliers: 'Suppliers',
      customers: 'Customers',
      customerLedger: 'Customer Ledger (Khata)',
      supplierLedger: 'Supplier Ledger (Khata)',
      reports: 'Reports & Analytics',
      expenses: 'Expenses',
      staff: 'Staff Management',
      subscription: 'Subscription',
      accountsGroup: 'Accounts & Khata',
      partnersGroup: 'Partner Registry',
      inventoryGroup: 'Sales & Inventory',
      notifications: 'Notifications',
      globalCatalog: 'Global Catalog',
      stores: 'Pharmacies',
      users: 'User Accounts',
      subscriptions: 'Plan Management',
      payments: 'Payment Records',
      contacts: 'Support Inbox',
      systemManagement: 'System Control',
      addCompany: 'Add Company',
      addGlobalMedicine: 'Add Global Medicine',
      subscription: 'Subscription',
      sub: {
        active: 'Active',
        gracePeriod: 'Grace Period',
        expired: 'Expired',
        blocked: 'Blocked',
        trial: '1-Month Free Trial',
        startTrial: 'Start 1-Month Free Trial'
      },

      // Customer Pro UI
      totalDebt: 'Total Outstanding Debt',
      activeCustomers: 'Active Customers',
      newThisMonth: 'New This Month',
      saveCustomerToggle: 'Save as Regular Customer',
      viewStatement: 'View Detailed Statement',
      recordPaymentShort: 'Record Payment',
      debtHistory: 'Debt History',
      creditSales: 'Credit Sales',
      legal: 'Legal',
      support: 'Support',
      ourStory: 'Our Story',
      privacyPolicy: 'Privacy Policy',
      termsOfUse: 'Terms of Use',

      // Auth
      login: 'Login',
      email: 'Email',
      password: 'Password',
      rememberMe: 'Remember me',
      forgotPassword: 'Forgot password?',
      loginHeading: 'Professional Medical Store Management',
      invalidLogin: 'Invalid email or password',

      // Dashboard (Store)
      welcomeBack: 'Welcome back to ShifaHub',
      liveUpdates: 'Live Updates',
      currentTime: 'Current Time',
      todaySales: "Today's Sales",
      dailyRevenue: "Today's Revenue",
      monthlyRevenue: 'Monthly Revenue',
      monthlyExpenses: 'Monthly Expenses',
      netLoss: 'Net Loss',
      sales: 'sales',
      monthlySales: 'Monthly Sales',
      lowStock: 'Low Stock',
      expiringSoon: 'Expiring Soon',
      recentSales: 'Recent Sales',
      recentExpenses: 'Recent Expenses',
      viewAll: 'View All',
      realTimeLog: 'Real-time transaction log',
      completed: 'Completed',
      expiryAlerts: 'Expiry Alerts',
      criticalUpdates: 'Critical inventory updates',
      expiresIn: 'Expires in {{days}} days',
      moveToStock: 'Move to Stock',
      runExpiryCheck: 'Run Expiry Check',

      // Medicines
      addMedicine: 'Add Medicine',
      medicineName: 'Medicine Name',
      batchNumber: 'Batch Number',
      expiry: 'Expiry Date',
      stock: 'Stock',
      category: 'Category',
      salePrice: 'Sale Price (PKR)',
      medicineInfo: 'Medicine Info',
      outOfStock: 'Out of Stock',
      totalItems: 'Total Items',
      manageInventory: 'Manage your inventory and track expiry dates',
      searchMedicines: 'Search medicines by name or batch...',
      inStock: 'In Stock',

      // Sales (POS)
      quickPos: 'Quick POS',
      online: 'Online',
      offline: 'Offline Mode',
      typeMedicine: 'Type medicine name or scan batch...',
      cartEmpty: 'Your cart is empty',
      searchToItems: 'Search medicines to add items',
      qty: 'Qty',
      total: 'Total',
      item: 'Item',
      customerInfo: 'Customer Info',
      phoneOptional: 'Phone Number (Optional)',
      fullName: 'Full Name',
      paymentSummary: 'Payment Summary',
      subtotal: 'Subtotal',
      discount: 'Discount',
      totalDue: 'Total Due',
      cash: 'Cash',
      card: 'Card',
      completeCheckout: 'Complete Checkout',
      checkoutSuccess: 'Success!',
      saleRecorded: 'Sale recorded successfully',
      invoiceId: 'Invoice ID',
      print: 'Print',
      invoice: 'Invoice',
      newSale: 'New Sale',
      notEnoughStock: 'Not enough stock!',
      maxStockReached: 'Maximum stock reached',

      // Suppliers & Customers
      address: 'Address',
      phone: 'Phone',
      company: 'Company',
      lastPurchase: 'Last Purchase',
      contactPerson: 'Contact Person',

      // Public Pages
      nav: {
        home: 'Home',
        about: 'About',
        contact: 'Contact'
      },
      home: {
        subtitle: "Modern, affordable, and offline-ready medical store management software for Pakistan.",
        getStarted: "Get Started",
        features: "Why ShifaHub?",
        offline: "Works Offline",
        offlineDesc: "No internet? No problem. ShifaHub works during load-shedding or poor connectivity.",
        urdu: "Urdu Interface",
        urduDesc: "Full Urdu support so every store owner can use it easily.",
        simple: "Simple & Fast",
        simpleDesc: "Designed for busy medical stores — minimal clicks, maximum efficiency.",
        footerDesc: "Empowering local medical stores across Pakistan with world-class pharmacy management technology. Simple, reliable, and offline-ready."
      },
      about: {
        title: "About ShifaHub",
        mission: "Our Mission",
        missionText: "To empower every medical store in Pakistan with simple, reliable, and affordable software."
      },
      contact: {
        title: "Contact Us",
        intro: "Interested in using ShifaHub for your medical store? Reach out!",
        send: "Send Message",
        info: "Contact Info"
      }
    }
  },
  ur: {
    translation: {
      // Common
      shifa: 'شِفا',
      hub: 'ہب',
      save: 'محفوظ کریں',
      cancel: 'منسوخ کریں',
      logout: 'لاگ آؤٹ',
      settings: 'ترتیبات',
      search: 'تلاش',
      actions: 'کارروائی',
      edit: 'ترمیم',
      delete: 'ڈیلیٹ',
      expense: 'اخراجات',
      previous: 'پچھلا',
      next: 'اگلا',
      export: 'ایکسپورٹ',
      status: 'حالت',
      loading: 'لوڈ ہو رہا ہے...',
      noData: 'کوئی ڈیٹا نہیں ملا',
      back: 'واپس',
      manageStore: 'اسٹور سنبھالیں',
      auditLogs: 'آڈٹ لاگز',

      // Nav/Sidebar
      dashboard: 'ڈیش بورڈ',
      medicines: 'ادویات',
      sales: 'فروخت',
      suppliers: 'سپلائرز',
      customers: 'کسٹمرز',
      customerLedger: 'کسٹمر کھاتہ (ادھار)',
      supplierLedger: 'سپلائر کھاتہ (دینا)',
      reports: 'رپورٹس اور تجزیہ',
      expenses: 'اخراجات',
      staff: 'اسٹاف مینجمنٹ',
      subscription: 'سبسکرپشن',
      accountsGroup: 'حساب کتاب اور کھاتہ',
      partnersGroup: 'پارٹنر ریکارڈ',
      inventoryGroup: 'فروخت اور اسٹاک',
      notifications: 'اطلاعات',
      globalCatalog: 'عالمی کیٹلاگ',
      stores: 'فارمیسی نیٹ ورک',
      users: 'یوزرز مینجمنٹ',
      subscriptions: 'پلان مینجمنٹ',
      payments: 'ادائیگیوں کا ریکارڈ',
      contacts: 'سپورٹ ان باکس',
      systemManagement: 'سسٹم کنٹرول',
      addCompany: 'کمپنی شامل کریں',
      addGlobalMedicine: 'عالمی دوا شامل کریں',
      subscription: 'سبسکرپشن',
      sub: {
        active: 'فعال',
        gracePeriod: 'رعایتی مدت',
        expired: 'میعاد ختم',
        blocked: 'بلاک شدہ',
        trial: '1 مہینہ مفت ٹرائل',
        startTrial: '1 مہینہ مفت ٹرائل شروع کریں'
      },

      // Customer Pro UI (Urdu)
      totalDebt: 'کل ادھار رقم',
      activeCustomers: 'متحرک کسٹمرز',
      newThisMonth: 'اس ماہ کے نئے کسٹمرز',
      saveCustomerToggle: 'کسٹمر کا ریکارڈ محفوظ کریں',
      viewStatement: 'مکمل کھاتہ دیکھیں',
      recordPaymentShort: 'ادائیگی لیں',
      debtHistory: 'ادھار کی تفصیل',
      creditSales: 'ادھار فروخت',
      legal: 'قانونی',
      support: 'سپورٹ',
      ourStory: 'ہماری کہانی',
      privacyPolicy: 'پرائیویسی پالیسی',
      termsOfUse: 'استعمال کی شرائط',

      // Auth
      login: 'لاگ ان',
      email: 'ای میل',
      password: 'پاس ورڈ',
      rememberMe: 'مجھے یاد رکھیں',
      forgotPassword: 'پاس ورڈ بھول گئے؟',
      loginHeading: 'پیشہ ورانہ میڈیکل اسٹور مینجمنٹ',
      invalidLogin: 'غلط ای میل یا پاس ورڈ',

      // Dashboard (Store)
      welcomeBack: 'شِفا ہب میں خوش آمدید',
      liveUpdates: 'براہ راست اپ ڈیٹس',
      currentTime: 'موجودہ وقت',
      todaySales: 'آج کی فروخت',
      dailyRevenue: 'آج کی آمدنی',
      monthlyRevenue: 'ماہانہ آمدنی',
      monthlyExpenses: 'ماہانہ اخراجات',
      netLoss: 'کل نقصان',
      sales: 'فروخت',
      monthlySales: 'ماہانہ فروخت',
      lowStock: 'کم اسٹاک',
      expiringSoon: 'میعاد ختم ہو رہی ہے',
      recentSales: 'حالیہ فروخت',
      recentExpenses: 'حالیہ اخراجات',
      viewAll: 'سب دیکھیں',
      realTimeLog: 'ریئل ٹائم لین دین کی تفصیل',
      completed: 'مکمل',
      expiryAlerts: 'میعاد ختم ہونے کی وارننگ',
      criticalUpdates: 'اسٹاک کی اہم تفصیلات',
      expiresIn: '{{days}} دنوں میں ختم ہو جائے گی',
      moveToStock: 'اسٹاک میں منتقل کریں',
      runExpiryCheck: 'میعاد چیک کریں',

      // Medicines
      addMedicine: 'دوا شامل کریں',
      medicineName: 'دوا کا نام',
      batchNumber: 'بیچ نمبر',
      expiry: 'میعاد ختم ہونے کی تاریخ',
      stock: 'اسٹاک',
      category: 'قسم',
      salePrice: 'قیمتِ فروخت',
      medicineInfo: 'دوا کی معلومات',
      outOfStock: 'اسٹاک ختم',
      totalItems: 'کل اشیاء',
      manageInventory: 'اپنا اسٹاک سنبھالیں اور میعاد ٹریک کریں',
      searchMedicines: 'دوا کا نام یا بیچ نمبر تلاش کریں...',
      inStock: 'اسٹاک میں موجود',

      // Sales (POS)
      quickPos: 'فوری فروخت',
      online: 'آن لائن',
      offline: 'آف لائن موڈ',
      typeMedicine: 'دوا کا نام لکھیں یا بیچ اسکین کریں...',
      cartEmpty: 'آپ کی باسکٹ خالی ہے',
      searchToItems: 'سامان شامل کرنے کے لیے دوا تلاش کریں',
      qty: 'مقدار',
      total: 'کل',
      item: 'چیز',
      customerInfo: 'کسٹمر کی معلومات',
      phoneOptional: 'فون نمبر (اختیاری)',
      fullName: 'پورا نام',
      paymentSummary: 'ادائیگی کی تفصیل',
      subtotal: 'سب ٹوٹل',
      discount: 'رعایت',
      totalDue: 'کل واجب الادا',
      cash: 'نقد',
      card: 'کارڈ',
      completeCheckout: 'ادائیگی مکمل کریں',
      checkoutSuccess: 'کامیاب!',
      saleRecorded: 'فروخت کامیابی سے ریکارڈ ہو گئی',
      invoiceId: 'انوائس نمبر',
      print: 'پرنٹ کریں',
      invoice: 'انوائس',
      newSale: 'نئی فروخت',
      notEnoughStock: 'اسٹاک کافی نہیں ہے!',
      maxStockReached: 'اسٹاک کی حد ختم ہو گئی',

      // Suppliers & Customers
      address: 'پتہ',
      phone: 'فون',
      company: 'کمپنی',
      lastPurchase: 'آخری خریداری',
      contactPerson: 'رابطہ شخص',

      // Public Pages
      nav: {
        home: 'ہوم',
        about: 'ہمارے بارے میں',
        contact: 'رابطہ'
      },
      home: {
        subtitle: "پاکستان کے لیے جدید، سستا اور آف لائن میڈیکل اسٹور مینجمنٹ سافٹ ویئر۔",
        getStarted: "شروع کریں",
        features: "شِفا ہب کیوں؟",
        offline: "آف لائن کام کرتا ہے",
        offlineDesc: "انٹرنیٹ کے بغیر بھی کام جاری رکھیں۔ لوڈ شیڈنگ کے دوران کوئی پریشانی نہیں۔",
        urdu: "اردو انٹرفیس",
        urduDesc: "مکمل اردو سپورٹ تاکہ ہر اسٹور مالک آسانی سے استعمال کر سکے۔",
        simple: "آسان اور تیز",
        simpleDesc: "مصروف میڈیکل اسٹورز کے لیے ڈیزائن کیا گیا — کم کلکس، زیادہ کارکردگی۔",
        footerDesc: "پاکستان کے مقامی میڈیکل اسٹورز کو جدید ٹیکنالوجی سے لیس کرنا ہمارا مشن ہے۔ سادہ، قابل اعتماد اور آف لائن دستیاب۔"
      },
      about: {
        title: "شِفا ہب کے بارے میں",
        mission: "ہمارا مشن",
        missionText: "پاکستان کے ہر میڈیکل اسٹور کو سادہ، قابل اعتماد اور سستا سافٹ ویئر فراہم کرنا۔"
      },
      contact: {
        title: "ہم سے رابطہ کریں",
        intro: "اپنے میڈیکل اسٹور کے لیے شِفا ہب استعمال کرنے میں دلچسپی رکھتے ہیں؟ رابطہ کریں!",
        send: "پیغام بھیجیں",
        info: "رابطہ کی معلومات"
      }
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'ur',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;