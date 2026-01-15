// src/App.jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import AdminLayout from './layouts/AdminLayout';
import LandingLayout from './layouts/LandingLayout';

// Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import StoreList from './pages/admin/StoreList';
import CreateStore from './pages/admin/CreateStore';
import EditStore from './pages/admin/EditStore';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserList from './pages/admin/UserList';
import AnalyticsDashboard from './pages/admin/AnalyticsDashboard';
import Sales from './pages/sales/Sales';
import Returns from './pages/sales/Returns';
import MedicineList from './pages/inventory/MedicineList';
import StoreDashboard from './pages/dashboard/StoreDashboard';
import Suppliers from './pages/suppliers/Suppliers';
import Customers from './pages/customers/Customers';
import Settings from './pages/dashboard/Settings';
import Notifications from './pages/dashboard/Notifications';
import StaffManagement from './pages/staff/StaffManagement';
import Reports from './pages/reports/Reports';
import MySubscription from './pages/subscription/MySubscription';
import StartTrial from './pages/subscription/StartTrial';
import AdminSubscriptions from './pages/admin/AdminSubscriptions';
import AdminPayments from './pages/admin/AdminPayments';
import AdminProfile from './pages/admin/AdminProfile';
import ExpenseList from './pages/expenses/ExpenseList';
import CustomerLedger from './pages/ledger/CustomerLedger';
import SupplierLedger from './pages/ledger/SupplierLedger';
import CatalogImport from './pages/inventory/CatalogImport';
import AuditLogs from './pages/reports/AuditLogs';
import GlobalCatalog from './pages/admin/GlobalCatalog';
import ContactMessages from './pages/admin/ContactMessages';

// Routes
import ProtectedRoute from './routes/ProtectedRoute';
import PermissionRoute from './routes/PermissionRoute';
import AdminRoute from './routes/AdminRoute';
import StoreRoute from './routes/StoreRoute';
import RoleRoute from './routes/RoleRoute';

// Hooks
import { useOfflineSync } from './hooks/useOfflineSync';

function App() {
  useOfflineSync();

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<LandingLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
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
          <Route path="subscriptions" element={<AdminSubscriptions />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="catalog" element={<GlobalCatalog />} />
          <Route path="contacts" element={<ContactMessages />} />
          <Route path="profile" element={<AdminProfile />} />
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
          <Route path="medicines" element={
            <PermissionRoute required="manage_medicines">
              <MedicineList />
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
          {/* SECURITY: Audit logs restricted to owner role only */}
          <Route path="audit" element={
            <RoleRoute allowedRoles={['owner']}>
              <AuditLogs />
            </RoleRoute>
          } />
          <Route path="notifications" element={<Notifications />} />
          <Route path="subscription" element={<MySubscription />} />
          <Route path="subscription/start" element={<StartTrial />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;