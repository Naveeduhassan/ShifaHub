import AuditLog from '../models/AuditLog.js';

/**
 * Logs a sensitive action to the Audit Trail.
 * @param {Object} params - The log parameters.
 * @param {string} params.storeId - Store ID.
 * @param {string} params.staffId - User ID of the actor.
 * @param {string} params.action - Action type (e.g. 'PRICE_UPDATED').
 * @param {string} params.details - Human readable details.
 * @param {Object} [params.metadata] - Optional JSON data (old/new values).
 * @param {Object} [params.req] - Express Request object (to capture IP).
 */
export const logAudit = async ({ storeId, staffId, action, details, metadata = {}, req = null }) => {
    try {
        const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress) : 'SYSTEM';

        const log = new AuditLog({
            storeId,
            staffId,
            action,
            details,
            metadata,
            ipAddress
        });

        await log.save();
        // console.log(`[AUDIT] ${action}: ${details}`);
    } catch (err) {
        console.error('Audit Log Failed:', err.message);
        // We don't throw here to avoid failing the main transaction
    }
};
