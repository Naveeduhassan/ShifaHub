import GlobalSettings from '../models/GlobalSettings.js';

export const maintenanceCheck = async (req, res, next) => {
    try {
        const settings = await GlobalSettings.findOne();

        // If maintenance mode is ON
        if (settings && settings.maintenanceMode) {
            // Check if user is Super Admin or Admin (bypass)
            const isPlatformAdmin = req.user && (req.user.role === 'superAdmin' || req.user.role === 'admin' || req.user.role === 'support');

            console.log(`[MAINTENANCE] Mode: ON | User: ${req.user?.name || 'Unknown'} | Role: ${req.user?.role} | Bypass: ${isPlatformAdmin}`);

            if (!isPlatformAdmin) {
                return res.status(503).json({
                    msg: settings.maintenanceMessage || 'Platform is under maintenance.',
                    isMaintenance: true
                });
            }
        }
        next();
    } catch (err) {
        next();
    }
};
