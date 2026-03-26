// services/behaviorDetectionService.js
// Custom AI-like anomaly detection — statistical scoring, no ML required
import SecurityEvent from '../models/SecurityEvent.js';
import { blockIP, getGeoFromIP, getClientIP } from './securityService.js';
import { sendEmail, getTemplate } from './emailService.js';
import { logSecurityThreat } from './siemService.js';
import User from '../models/User.js';


// ─── In-Memory Tracking (no external dependency) ───
// Maps: IP → { timestamps[], endpoints[], payloadSizes[] }
const requestTracker = new Map();

// Clean up stale entries every 10 minutes
setInterval(() => {
    const cutoff = Date.now() - 10 * 60 * 1000;
    for (const [key, data] of requestTracker.entries()) {
        data.timestamps = data.timestamps.filter(t => t > cutoff);
        if (data.timestamps.length === 0) requestTracker.delete(key);
    }
}, 10 * 60 * 1000);

// ─── Config ───
const AUTO_BLOCK_THRESHOLD = parseInt(process.env.AUTO_BLOCK_THRESHOLD || '80', 10);
const VELOCITY_LIMIT = 30;          // max requests per minute
const ENDPOINT_ABUSE_LIMIT = 20;    // max hits to same endpoint per minute
const LARGE_PAYLOAD_BYTES = 1024 * 1024; // 1 MB

// Upload endpoints that legitimately accept large payloads
const UPLOAD_ENDPOINTS = ['/api/store/logo', '/api/backups', '/uploads'];

// Sensitive endpoints that get higher abuse scores
const SENSITIVE_ENDPOINTS = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/forgot',
    '/api/auth/reset-password',
    '/api/super-admin',
    '/api/staff',
    '/api/store/settings',
    '/api/backups'
];

// ═══════════════════════════════════════
// ANOMALY CHECKS
// ═══════════════════════════════════════

const checkRequestVelocity = (tracker) => {
    const oneMinuteAgo = Date.now() - 60 * 1000;
    const recentCount = tracker.timestamps.filter(t => t > oneMinuteAgo).length;

    if (recentCount > VELOCITY_LIMIT) {
        return { triggered: true, score: 30, detail: `${recentCount} requests in last minute (limit: ${VELOCITY_LIMIT})` };
    }
    return { triggered: false, score: 0 };
};

const checkEndpointAbuse = (tracker, endpoint) => {
    const oneMinuteAgo = Date.now() - 60 * 1000;
    const recentHits = tracker.endpoints.filter(e => e.path === endpoint && e.time > oneMinuteAgo).length;

    const isSensitive = SENSITIVE_ENDPOINTS.some(s => endpoint.startsWith(s));
    const limit = isSensitive ? Math.floor(ENDPOINT_ABUSE_LIMIT / 2) : ENDPOINT_ABUSE_LIMIT;

    if (recentHits > limit) {
        return { triggered: true, score: isSensitive ? 35 : 25, detail: `${recentHits} hits to ${endpoint} in 1 min (limit: ${limit})` };
    }
    return { triggered: false, score: 0 };
};

const checkUnusualHours = () => {
    // Pakistan Standard Time (UTC+5)
    const now = new Date();
    const pstHour = (now.getUTCHours() + 5) % 24;

    if (pstHour >= 2 && pstHour <= 5) {
        return { triggered: true, score: 15, detail: `Activity at ${pstHour}:00 PST (unusual hours: 2-5 AM)` };
    }
    return { triggered: false, score: 0 };
};

const checkLargePayload = (payloadSize, endpoint) => {
    const isUploadRoute = UPLOAD_ENDPOINTS.some(u => endpoint.startsWith(u));
    if (isUploadRoute) return { triggered: false, score: 0 };

    if (payloadSize > LARGE_PAYLOAD_BYTES) {
        const sizeMB = (payloadSize / (1024 * 1024)).toFixed(2);
        return { triggered: true, score: 20, detail: `${sizeMB} MB payload on non-upload route ${endpoint}` };
    }
    return { triggered: false, score: 0 };
};

const checkSequentialScanning = (tracker) => {
    // Detect sequential ID enumeration: /api/user/1, /api/user/2, /api/user/3...
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    const recentEndpoints = tracker.endpoints
        .filter(e => e.time > fiveMinutesAgo)
        .map(e => e.path);

    // Look for patterns like /api/xxx/{incrementing_id}
    const idPattern = /\/api\/\w+\/([a-f0-9]{24}|\d+)$/i;
    const apiPaths = recentEndpoints.filter(ep => idPattern.test(ep));

    if (apiPaths.length > 15) {
        // Count unique base paths (without the ID)
        const bases = new Set(apiPaths.map(p => p.replace(/\/[a-f0-9]{24}$|\/\d+$/i, '')));
        for (const base of bases) {
            const matchCount = apiPaths.filter(p => p.startsWith(base)).length;
            if (matchCount > 15) {
                return { triggered: true, score: 35, detail: `${matchCount} sequential requests to ${base}/* (possible enumeration)` };
            }
        }
    }
    return { triggered: false, score: 0 };
};

const checkGeoAnomaly = (ip, userId) => {
    // This is called during login — async check handled separately
    // Here we just mark it if the IP comes from a very different region
    return { triggered: false, score: 0 }; // Handled in securityService login flow
};

// ═══════════════════════════════════════
// MAIN ANALYSIS ENGINE
// ═══════════════════════════════════════

export const analyzeRequest = async (req) => {
    const ip = getClientIP(req);
    const endpoint = req.originalUrl || req.url || '';
    const method = req.method;
    const payloadSize = parseInt(req.headers['content-length'] || '0', 10);
    const userId = req.user?._id || null;

    // Get or create tracker for this IP
    if (!requestTracker.has(ip)) {
        requestTracker.set(ip, { timestamps: [], endpoints: [] });
    }
    const tracker = requestTracker.get(ip);

    // Record this request
    const now = Date.now();
    tracker.timestamps.push(now);
    tracker.endpoints.push({ path: endpoint, time: now, method });

    // Keep only last 10 minutes of data per IP
    const cutoff = now - 10 * 60 * 1000;
    tracker.timestamps = tracker.timestamps.filter(t => t > cutoff);
    tracker.endpoints = tracker.endpoints.filter(e => e.time > cutoff);

    // Run all anomaly checks
    const checks = [
        { name: 'rapid_requests', ...checkRequestVelocity(tracker) },
        { name: 'endpoint_abuse', ...checkEndpointAbuse(tracker, endpoint) },
        { name: 'unusual_hours', ...checkUnusualHours() },
        { name: 'large_payload', ...checkLargePayload(payloadSize, endpoint) },
        { name: 'sequential_scanning', ...checkSequentialScanning(tracker) }
    ];

    const triggeredChecks = checks.filter(c => c.triggered);
    const totalScore = triggeredChecks.reduce((sum, c) => sum + c.score, 0);
    const cappedScore = Math.min(totalScore, 100);

    // Determine risk level
    let riskLevel = 'normal';
    if (cappedScore >= 81) riskLevel = 'critical';
    else if (cappedScore >= 61) riskLevel = 'high';
    else if (cappedScore >= 31) riskLevel = 'suspicious';

    // Only log and act on non-normal scores
    if (riskLevel !== 'normal' && triggeredChecks.length > 0) {
        const result = {
            score: cappedScore,
            riskLevel,
            checks: triggeredChecks.map(c => ({ name: c.name, score: c.score, detail: c.detail })),
            actionTaken: 'logged'
        };

        // Determine action based on risk level
        if (riskLevel === 'critical') {
            // Auto-block IP
            result.actionTaken = 'ip_blocked';
            await blockIP(ip, triggeredChecks[0]?.name || 'behavior_anomaly', 60, cappedScore);

            // Log to SIEM (Real-time alerting)
            logSecurityThreat('CRITICAL_ANOMALY_BLOCKED', { ip, cappedScore, triggeredChecks, endpoint, method, userId });

            // Alert super admins

            try {
                const superAdmins = await User.find({ role: 'superAdmin', isActive: true });
                for (const admin of superAdmins) {
                    const template = getTemplate('security_alert', {
                        title: '🚨 Critical Security Event — IP Auto-Blocked',
                        message: `IP <strong>${ip}</strong> has been auto-blocked (Risk Score: ${cappedScore}/100).<br><br>` +
                            `<strong>Triggered Checks:</strong><br>` +
                            triggeredChecks.map(c => `• ${c.name}: ${c.detail} (+${c.score})`).join('<br>') +
                            `<br><br>Endpoint: <code>${method} ${endpoint}</code>` +
                            (userId ? `<br>User ID: ${userId}` : '')
                    });
                    await sendEmail(admin.email, template.subject, `IP ${ip} blocked`, template.html);
                }
            } catch (emailErr) {
                console.error('Failed to alert admins:', emailErr.message);
            }
        } else if (riskLevel === 'high') {
            result.actionTaken = 'admin_alerted';
            logSecurityThreat('HIGH_RISK_ANOMALY', { ip, cappedScore, triggeredChecks, endpoint, method, userId });
        }


        // Log security event (async, don't block response)
        SecurityEvent.create({
            type: triggeredChecks[0]?.name || 'rapid_requests',
            userId: userId || null,
            ipAddress: ip,
            endpoint,
            method,
            riskScore: cappedScore,
            riskLevel,
            metadata: {
                checks: triggeredChecks,
                payloadSize,
                userAgent: req.headers['user-agent']?.substring(0, 200)
            },
            actionTaken: result.actionTaken
        }).catch(err => console.error('SecurityEvent log failed:', err.message));

        return result;
    }

    return { score: 0, riskLevel: 'normal', checks: [], actionTaken: null };
};

// ═══════════════════════════════════════
// FAILED AUTH BURST CHECK (called from auth)
// ═══════════════════════════════════════

export const checkFailedAuthBurst = async (ip) => {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);

    try {
        // Use LoginAttempt model for auth-specific burst detection
        const { default: LoginAttempt } = await import('../models/LoginAttempt.js');
        const recentFailures = await LoginAttempt.countDocuments({
            ipAddress: ip,
            success: false,
            createdAt: { $gte: twoMinutesAgo }
        });

        if (recentFailures >= 5) {
            return { triggered: true, score: 30, detail: `${recentFailures} auth failures from IP in 2 minutes` };
        }
    } catch {
        // Fail silently
    }

    return { triggered: false, score: 0 };
};

export default { analyzeRequest, checkFailedAuthBurst };
