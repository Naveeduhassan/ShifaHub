// constants/permissions.js

export const PERMISSIONS = {
    // Basic Access
    VIEW_DASHBOARD: 'view_dashboard',

    // Inventory Management
    MANAGE_MEDICINES: 'manage_medicines',
    VIEW_INVENTORY: 'view_inventory',

    // Sales & Transactions
    MANAGE_SALES: 'manage_sales',
    MANAGE_RETURNS: 'manage_returns',
    VOID_SALES: 'void_sales',

    // Customer & Supplier Management
    MANAGE_CUSTOMERS: 'manage_customers',
    MANAGE_SUPPLIERS: 'manage_suppliers',

    // Financial & Reporting
    VIEW_REPORTS: 'view_reports',
    VIEW_FINANCIAL_REPORTS: 'view_financial_reports',
    MANAGE_EXPENSES: 'manage_expenses',
    EXPORT_DATA: 'export_data',

    // Staff & Administration
    MANAGE_STAFF: 'manage_staff',
    DELETE_RECORDS: 'delete_records',

    // Advanced Features
    MANAGE_SETTINGS: 'manage_settings',
    VIEW_AUDIT_LOGS: 'view_audit_logs'
};

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);
