import React from 'react';
import { getAuthData } from '../../utils/auth';
import { PERMISSIONS } from '../../constants/permissions';

/**
 * PermissionGuard Component
 * Wraps elements that require specific staff/owner permissions.
 */
const PermissionGuard = ({
    permission,
    children,
    fallback = null,
    all = false // If true, requires ALL permissions in array
}) => {
    const auth = getAuthData();

    // Safety check
    if (!auth) return fallback;

    // Owners and SuperAdmins bypass all permission checks
    if (auth.role === 'owner' || auth.role === 'superAdmin') {
        return <>{children}</>;
    }

    const userPermissions = auth.permissions || [];
    const required = Array.isArray(permission) ? permission : [permission];

    const hasAccess = all
        ? required.every(p => userPermissions.includes(p))
        : required.some(p => userPermissions.includes(p));

    if (hasAccess) {
        return <>{children}</>;
    }

    return fallback;
};

export default PermissionGuard;
