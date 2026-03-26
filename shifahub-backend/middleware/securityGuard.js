// middleware/securityGuard.js
// Global security middleware — applied to ALL API routes
import { isIPBlocked, getClientIP } from '../services/securityService.js';
import { analyzeRequest } from '../services/behaviorDetectionService.js';

/**
 * Global Security Guard Middleware
 * 1. Checks IP blacklist → reject blocked IPs (403)
 * 2. Runs behavior analysis → score each request
 * 3. Tracks device fingerprint from header
 * 4. Logs request metadata
 */
const securityGuard = async (req, res, next) => {
    try {
        const ip = getClientIP(req);

        // ─── Step 1: IP Blacklist Check ───
        const blockResult = await isIPBlocked(ip);
        if (blockResult.blocked) {
            return res.status(403).json({
                success: false,
                msg: 'Access denied. Your IP has been temporarily blocked due to suspicious activity.',
                error: {
                    code: 'IP_BLOCKED',
                    reason: blockResult.reason,
                    expiresAt: blockResult.expiresAt,
                    remainingMs: blockResult.remainingMs
                }
            });
        }

        // ─── Step 2: Behavior Analysis ───
        const analysis = await analyzeRequest(req);

        // Attach analysis to request for downstream use
        req.securityAnalysis = analysis;
        req.clientIP = ip;
        req.deviceFingerprint = req.headers['x-device-fingerprint'] || req.body?.deviceFingerprint || null;

        // If risk is critical and IP was blocked, the blockIP already happened in the analyzer
        // If risk is high, we allow the request but flag it
        if (analysis.riskLevel === 'critical') {
            return res.status(403).json({
                success: false,
                msg: 'Request blocked due to anomalous behavior. If you believe this is an error, please wait and try again.',
                error: {
                    code: 'BEHAVIOR_BLOCKED',
                    riskScore: analysis.score
                }
            });
        }

        next();
    } catch (err) {
        // CRITICAL: Never block requests on security middleware failure
        // Fail open to avoid breaking the app for legitimate users
        console.error('SecurityGuard error (failing open):', err.message);
        next();
    }
};

export default securityGuard;
