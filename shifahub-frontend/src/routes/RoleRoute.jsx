import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAuthData } from '../utils/auth';
import toast from 'react-hot-toast';

/**
 * RoleRoute - Restricts access based on user role (not permissions)
 * Use this for features that should ONLY be accessible to specific roles
 * Example: Audit logs should only be accessible to 'owner' role
 */
const RoleRoute = ({ children, allowedRoles }) => {
    const auth = getAuthData();
    const location = useLocation();

    // 1. If not logged in, redirect to login
    if (!auth) {
        return <Navigate to="/auth/login" state={{ from: location }} replace />;
    }

    // 2. Check if user's role is in the allowed roles array
    const hasAccess = allowedRoles.includes(auth.role);

    if (!hasAccess) {
        return <AccessDeniedRedirect />;
    }

    return children;
};

const AccessDeniedRedirect = () => {
    useEffect(() => {
        toast.error('Access Restricted: This feature is only available to store owners.');
    }, []);

    return <Navigate to="/dashboard" replace />;
};

export default RoleRoute;
