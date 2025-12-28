// src/routes/AdminRoute.jsx
import React from 'react';
import ProtectedRoute from './ProtectedRoute';

const AdminRoute = ({ children }) => {
    return (
        <ProtectedRoute requiredRole="superAdmin">
            {children}
        </ProtectedRoute>
    );
};

export default AdminRoute;