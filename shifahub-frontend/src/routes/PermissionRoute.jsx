import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAuthData } from '../utils/auth';
import toast from 'react-hot-toast';

const PermissionRoute = ({ children, required }) => {
    const auth = getAuthData();
    const location = useLocation();

    // 1. If not logged in, let the underlying protected route handle it, 
    //    or redirect to login here for safety.
    if (!auth) {
        return <Navigate to="/auth/login" state={{ from: location }} replace />;
    }

    // 2. Owner / SuperAdmin has access to everything
    //    (SuperAdmin usually has their own layout, but if they access store routes, allow it)
    if (auth.role === 'owner' || auth.role === 'superAdmin') {
        return children;
    }

    // 3. Check specific permission
    const hasPermission = auth.permissions && auth.permissions.includes(required);

    if (!hasPermission) {
        // Show alert only once per navigation block (useEffect ensures it doesn't spam during render if we used state, 
        // but here we are returning Navigate immediately. We can trigger toast before return)
        // However, triggering side effects directly in render is bad practice.
        // Better to use useEffect for the toast, but we need to prevent rendering children.

        // Return a component that triggers the toast on mount and redirects
        return <AccessDeniedRedirect />;
    }

    return children;
};

const AccessDeniedRedirect = () => {
    useEffect(() => {
        toast.error('Access Restricted: You do not have permission to view this page.');
    }, []);

    return <Navigate to="/dashboard" replace />;
};

export default PermissionRoute;
