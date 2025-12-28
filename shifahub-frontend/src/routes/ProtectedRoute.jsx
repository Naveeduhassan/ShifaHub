// src/routes/ProtectedRoute.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { getAuthData, isAuthenticated } from '../utils/auth';

const ProtectedRoute = ({ children, requiredRole = null }) => {
    const auth = getAuthData();
    
    if (!auth) {
        return <Navigate to="/auth/login" replace />;
    }

    if (requiredRole && auth.role !== requiredRole) {
        if (auth.role === 'superAdmin') {
            return <Navigate to="/admin/stores" replace />;
        }
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

export default ProtectedRoute;