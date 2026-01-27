import GlobalSettings from '../models/GlobalSettings.js';

export const maintenanceCheck = async (req, res, next) => {
    try {
        const settings = await GlobalSettings.findOne();
        if (settings && settings.maintenanceMode && req.user?.role !== 'superAdmin') {
            return res.status(503).json({
                msg: settings.maintenanceMessage || 'Platform is under maintenance.',
                isMaintenance: true
            });
        }
        next();
    } catch (err) {
        next();
    }
};
