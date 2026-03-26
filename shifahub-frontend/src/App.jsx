// src/App.jsx
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Layouts - Keep statically imported for faster FCP
import DashboardLayout from './layouts/DashboardLayout';
import AdminLayout from './layouts/AdminLayout';
import LandingLayout from './layouts/LandingLayout';

// Shared Components
import PermissionGuard from './components/shared/PermissionGuard';
import AccessDenied from './components/shared/AccessDenied';
import { PERMISSIONS } from './constants/permissions';

// Routes - Keep statically imported
import ProtectedRoute from './routes/ProtectedRoute';
import PermissionRoute from './routes/PermissionRoute';
import AdminRoute from './routes/AdminRoute';
import StoreRoute from './routes/StoreRoute';
import RoleRoute from './routes/RoleRoute';

// Hooks
import { useOfflineSync } from './hooks/useOfflineSync';

// Lazy Load Pages
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));

// Admin Pages
const StoreList = lazy(() => import('./pages/admin/StoreList'));
const CreateStore = lazy(() => import('./pages/admin/CreateStore'));
const EditStore = lazy(() => import('./pages/admin/EditStore'));
const LegalManager = lazy(() => import('./pages/super-admin/LegalManager'));
const HelpManager = lazy(() => import('./pages/super-admin/HelpManager'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const UserList = lazy(() => import('./pages/admin/UserList'));
const AnalyticsDashboard = lazy(() => import('./pages/admin/AnalyticsDashboard'));
const AdminSubscriptions = lazy(() => import('./pages/admin/AdminSubscriptions'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'));
const GlobalCatalog = lazy(() => import('./pages/admin/GlobalCatalog'));
const ContactMessages = lazy(() => import('./pages/admin/ContactMessages'));
const AdminPlanManager = lazy(() => import('./pages/admin/AdminPlanManager'));
const CommunicationCenter = lazy(() => import('./pages/admin/CommunicationCenter'));
const SystemMaintenance = lazy(() => import('./pages/admin/SystemMaintenance'));
const AdminTeam = lazy(() => import('./pages/admin/AdminTeam'));
const FeatureFlagManager = lazy(() => import('./pages/admin/FeatureFlagManager'));
const CustomFeatureRequests = lazy(() => import('./pages/admin/CustomFeatureRequests'));
const AdminSecurity = lazy(() => import('./pages/admin/AdminSecurity'));
const AdminAddonManager = lazy(() => import('./pages/admin/AdminAddonManager'));

// Store Dashboard Pages
const Sales = lazy(() => import('./pages/sales/Sales'));
const Returns = lazy(() => import('./pages/sales/Returns'));
const MedicineList = lazy(() => import('./pages/inventory/MedicineList'));
const SmartReceive = lazy(() => import('./pages/purchases/SmartReceive'));
const StoreDashboard = lazy(() => import('./pages/dashboard/StoreDashboard'));
const Suppliers = lazy(() => import('./pages/suppliers/Suppliers'));
const Customers = lazy(() => import('./pages/customers/Customers'));
const Settings = lazy(() => import('./pages/dashboard/Settings'));
const Notifications = lazy(() => import('./pages/dashboard/Notifications'));
const StaffManagement = lazy(() => import('./pages/staff/StaffManagement'));
const Reports = lazy(() => import('./pages/reports/Reports'));
const MySubscription = lazy(() => import('./pages/subscription/MySubscription'));
const StartTrial = lazy(() => import('./pages/subscription/StartTrial'));
const ExpenseList = lazy(() => import('./pages/expenses/ExpenseList'));
const CustomerLedger = lazy(() => import('./pages/ledger/CustomerLedger'));
const SupplierLedger = lazy(() => import('./pages/ledger/SupplierLedger'));
const CatalogImport = lazy(() => import('./pages/inventory/CatalogImport'));
const InventoryIntelligence = lazy(() => import('./pages/reports/InventoryIntelligence'));
const FinancialHealth = lazy(() => import('./pages/reports/FinancialHealth'));
const SalesAnalytics = lazy(() => import('./pages/reports/SalesAnalytics'));
const OperationalIntelligence = lazy(() => import('./pages/reports/OperationalIntelligence'));
const LegalDashboard = lazy(() => import('./pages/dashboard/LegalDashboard'));
const HelpCenter = lazy(() => import('./pages/common/HelpCenter'));
const Changelog = lazy(() => import('./pages/common/Changelog'));
const StoreAddons = lazy(() => import('./pages/dashboard/StoreAddons'));

// Legal Pages
const Terms = lazy(() => import('./pages/legal/Terms'));
const Privacy = lazy(() => import('./pages/legal/Privacy'));
const Refund = lazy(() => import('./pages/legal/Refund'));
const SLA = lazy(() => import('./pages/legal/SLA'));

// Loading Spinner Component
const LoadingSpinner = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-12 h-12 border-4 border-shifa-blue border-t-transparent rounded-full animate-spin" />
  </div>
);

function App() {
  useOfflineSync();

  return (
    <BrowserRouter>
      <Toaster position="top-right" reverseOrder={false} />
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route element={<LandingLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/refund" element={<Refund />} />
            <Route path="/sla" element={<SLA />} />
          </Route>

          <Route path="/auth/login" element={<Login />} />
          <Route path="/auth/register" element={<Register />} />
          <Route path="/auth/forgot" element={<ForgotPassword />} />
          <Route path="/auth/reset-password" element={<ResetPassword />} />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="analytics" element={<AnalyticsDashboard />} />
            <Route path="stores" element={<StoreList />} />
            <Route path="stores/create" element={<CreateStore />} />
            <Route path="stores/edit/:id" element={<EditStore />} />
            <Route path="users" element={<UserList />} />
            <Route path="team" element={<AdminTeam />} />
            <Route path="plans" element={<AdminPlanManager />} />
            <Route path="subscriptions" element={<AdminSubscriptions />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="features" element={<FeatureFlagManager />} />
            <Route path="marketplace/manager" element={<AdminAddonManager />} />
            <Route path="custom-features" element={<CustomFeatureRequests />} />
            <Route path="catalog" element={<GlobalCatalog />} />
            <Route path="contacts" element={<ContactMessages />} />
            <Route path="broadcasts" element={<CommunicationCenter />} />
            <Route path="system" element={<SystemMaintenance />} />
            <Route path="security" element={<AdminSecurity />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="legal" element={<LegalManager />} />

            <Route path="help-cms" element={<HelpManager />} />
            <Route path="settings" element={<Navigate to="/admin/profile" replace />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="help" element={<HelpCenter />} />
            <Route path="changelog" element={<Changelog />} />
          </Route>

          {/* Store Routes */}
          <Route
            path="/dashboard"
            element={
              <StoreRoute>
                <DashboardLayout />
              </StoreRoute>
            }
          >
            <Route index element={<StoreDashboard />} />
            <Route path="marketplace" element={<StoreAddons />} />
            <Route path="medicines" element={
              <PermissionRoute required="manage_medicines">
                <MedicineList />
              </PermissionRoute>
            } />
            <Route path="smart-receive" element={
              <PermissionRoute required="manage_medicines">
                <SmartReceive />
              </PermissionRoute>
            } />
            <Route path="inventory/catalog" element={
              <PermissionRoute required="manage_medicines">
                <CatalogImport />
              </PermissionRoute>
            } />
            <Route path="sales" element={
              <PermissionRoute required="manage_sales">
                <Sales />
              </PermissionRoute>
            } />
            <Route path="returns" element={
              <PermissionRoute required="manage_sales">
                <Returns />
              </PermissionRoute>
            } />
            <Route path="suppliers" element={
              <PermissionRoute required="manage_suppliers">
                <Suppliers />
              </PermissionRoute>
            } />
            <Route path="customers" element={
              <PermissionRoute required="manage_customers">
                <Customers />
              </PermissionRoute>
            } />
            <Route path="ledger/customer" element={
              <PermissionRoute required="manage_customers">
                <CustomerLedger />
              </PermissionRoute>
            } />
            <Route path="ledger/supplier" element={
              <PermissionRoute required="manage_suppliers">
                <SupplierLedger />
              </PermissionRoute>
            } />
            <Route path="expenses" element={
              <PermissionRoute required="manage_sales">
                <ExpenseList />
              </PermissionRoute>
            } />
            <Route path="staff" element={
              <PermissionRoute required="manage_staff">
                <StaffManagement />
              </PermissionRoute>
            } />
            <Route path="reports" element={
              <PermissionRoute required="view_reports">
                <Reports />
              </PermissionRoute>
            } />
            <Route path="reports/sales-analytics" element={
              <PermissionRoute required="view_reports">
                <SalesAnalytics />
              </PermissionRoute>
            } />
            <Route path="reports/inventory-intelligence" element={
              <PermissionRoute required="view_reports">
                <InventoryIntelligence />
              </PermissionRoute>
            } />
            <Route path="reports/financial-health" element={
              <PermissionRoute required="view_reports">
                <FinancialHealth />
              </PermissionRoute>
            } />
            <Route path="reports/operational-intelligence" element={
              <PermissionRoute required="view_reports">
                <OperationalIntelligence />
              </PermissionRoute>
            } />
            <Route path="notifications" element={<Notifications />} />
            <Route path="subscription" element={<MySubscription />} />
            <Route path="subscription/start" element={<StartTrial />} />
            <Route path="legal" element={<LegalDashboard />} />
            <Route path="settings" element={
              <PermissionGuard
                permission={PERMISSIONS.MANAGE_SETTINGS}
                fallback={<AccessDenied />}
              >
                <Settings />
              </PermissionGuard>
            } />
            <Route path="help" element={<HelpCenter />} />
            <Route path="changelog" element={<Changelog />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;