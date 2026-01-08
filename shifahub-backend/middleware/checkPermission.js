const checkPermission = (requiredPermission) => {
    return (req, res, next) => {
        // Owner has all permissions
        if (req.user && req.user.role === 'owner') {
            return next();
        }

        // Check if user has the required permission
        if (req.user && req.user.permissions) {
            const required = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
            // Check if user has AT LEAST ONE of the required permissions
            const hasAccess = required.some(p => req.user.permissions.includes(p));

            if (hasAccess) return next();
        }

        return res.status(403).json({ msg: 'Access denied: You do not have the required permission' });
    };
};

export default checkPermission;
