// services/securityService.js
import LoginAttempt from '../models/LoginAttempt.js';
import BlockedIP from '../models/BlockedIP.js';
import SecurityEvent from '../models/SecurityEvent.js';
import User from '../models/User.js';
import { sendEmail, getTemplate } from './emailService.js';
import { logAudit } from './auditService.js';
import { logSecurityThreat } from './siemService.js';
import jwt from 'jsonwebtoken';

import crypto from 'crypto';

// ─── IP Geolocation (free, offline) ───
let geoipLookup = null;
try {
    const geoip = await import('geoip-lite');
    geoipLookup = geoip.default?.lookup || geoip.lookup;
} catch {
    console.warn('⚠️ geoip-lite not available. IP geolocation disabled.');
}

// ─── Config ───
const MAX_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5', 10);
const CAPTCHA_SECRET = process.env.CAPTCHA_SECRET || 'shifahub_captcha_secret_2025';

// Progressive lockout tiers
const LOCKOUT_TIERS = [
    { threshold: 5, durationMinutes: 5 },
    { threshold: 10, durationMinutes: 15 },
    { threshold: 15, durationMinutes: 60 }
];

// ═══════════════════════════════════════
// IP GEOLOCATION
// ═══════════════════════════════════════

export const getGeoFromIP = (ip) => {
    if (!geoipLookup) return { country: 'Unknown', city: 'Unknown', region: 'Unknown' };

    // Strip IPv6-mapped IPv4 prefix
    const cleanIP = ip?.replace('::ffff:', '') || '';

    // Skip private/local IPs
    if (cleanIP === '127.0.0.1' || cleanIP === '::1' || cleanIP.startsWith('192.168') || cleanIP.startsWith('10.')) {
        return { country: 'Local', city: 'Localhost', region: 'Local' };
    }

    const geo = geoipLookup(cleanIP);
    if (!geo) return { country: 'Unknown', city: 'Unknown', region: 'Unknown' };

    return {
        country: geo.country || 'Unknown',
        city: geo.city || 'Unknown',
        region: geo.region || 'Unknown'
    };
};

// ═══════════════════════════════════════
// IP EXTRACTION
// ═══════════════════════════════════════

export const getClientIP = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) return forwarded.split(',')[0].trim();
    return req.socket?.remoteAddress || req.ip || 'unknown';
};

// ═══════════════════════════════════════
// LOGIN ATTEMPT TRACKING
// ═══════════════════════════════════════

export const recordLoginAttempt = async ({ email, ip, userAgent, fingerprint, success, failureReason = null }) => {
    try {
        const geo = getGeoFromIP(ip);
        await LoginAttempt.create({
            email,
            ipAddress: ip,
            userAgent: userAgent || '',
            deviceFingerprint: fingerprint || null,
            success,
            failureReason,
            geoLocation: geo
        });
    } catch (err) {
        console.error('Failed to record login attempt:', err.message);
    }
};

// ═══════════════════════════════════════
// ACCOUNT LOCKOUT
// ═══════════════════════════════════════

export const checkAccountLock = (user) => {
    if (!user.lockUntil) return { locked: false };

    const now = new Date();
    if (user.lockUntil > now) {
        const remainingMs = user.lockUntil.getTime() - now.getTime();
        return {
            locked: true,
            lockUntil: user.lockUntil,
            remainingMs,
            remainingSeconds: Math.ceil(remainingMs / 1000)
        };
    }

    return { locked: false };
};

export const incrementFailedAttempts = async (user) => {
    const attempts = (user.failedLoginAttempts || 0) + 1;
    const update = { failedLoginAttempts: attempts };

    // Find appropriate lockout tier
    for (let i = LOCKOUT_TIERS.length - 1; i >= 0; i--) {
        if (attempts >= LOCKOUT_TIERS[i].threshold) {
            const lockDuration = LOCKOUT_TIERS[i].durationMinutes * 60 * 1000;
            update.lockUntil = new Date(Date.now() + lockDuration);

            // Send account locked email
            try {
                const template = getTemplate('account_locked', {
                    name: user.name,
                    attempts,
                    lockMinutes: LOCKOUT_TIERS[i].durationMinutes,
                    lockUntil: update.lockUntil.toISOString()
                });
                await sendEmail(user.email, template.subject, `Your account has been locked for ${LOCKOUT_TIERS[i].durationMinutes} minutes.`, template.html);
            } catch (emailErr) {
                console.error('Failed to send lock email:', emailErr.message);
            }

            // Log security event
            await SecurityEvent.create({
                type: 'account_locked',
                userId: user._id,
                storeId: user.storeId || null,
                ipAddress: user.lastLoginIP || 'unknown',
                riskScore: Math.min(attempts * 10, 100),
                riskLevel: attempts >= 15 ? 'critical' : attempts >= 10 ? 'high' : 'suspicious',
                metadata: { attempts, lockMinutes: LOCKOUT_TIERS[i].durationMinutes },
                actionTaken: 'logged'
            });

            // Log to SIEM (Real-time alerting)
            logSecurityThreat('ACCOUNT_LOCKED', { userId: user._id, email: user.email, attempts, lockMinutes: LOCKOUT_TIERS[i].durationMinutes });

            break;

        }
    }

    await User.findByIdAndUpdate(user._id, update);
    return { attempts, locked: !!update.lockUntil, lockUntil: update.lockUntil || null };
};

export const resetFailedAttempts = async (user) => {
    if (user.failedLoginAttempts > 0 || user.lockUntil) {
        await User.findByIdAndUpdate(user._id, {
            failedLoginAttempts: 0,
            lockUntil: null
        });
    }
};

// ═══════════════════════════════════════
// DEVICE / IP ANOMALY DETECTION
// ═══════════════════════════════════════

export const isNewDeviceOrIP = (user, ip, fingerprint) => {
    const cleanIP = ip?.replace('::ffff:', '') || '';
    const isNewIP = !user.knownIPs?.includes(cleanIP);
    const isNewDevice = fingerprint ? !user.knownDevices?.includes(fingerprint) : false;

    return { isNewIP, isNewDevice };
};

export const addKnownDeviceAndIP = async (user, ip, fingerprint) => {
    const cleanIP = ip?.replace('::ffff:', '') || '';
    const updates = {};

    if (cleanIP && !user.knownIPs?.includes(cleanIP)) {
        const knownIPs = [...(user.knownIPs || []), cleanIP].slice(-20); // Keep last 20
        updates.knownIPs = knownIPs;
    }

    if (fingerprint && !user.knownDevices?.includes(fingerprint)) {
        const knownDevices = [...(user.knownDevices || []), fingerprint].slice(-10); // Keep last 10
        updates.knownDevices = knownDevices;
    }

    if (Object.keys(updates).length > 0) {
        await User.findByIdAndUpdate(user._id, updates);
    }
};

export const sendSuspiciousLoginAlert = async (user, ip, userAgent, fingerprint) => {
    try {
        const geo = getGeoFromIP(ip);
        const template = getTemplate('suspicious_login', {
            name: user.name,
            ip,
            city: geo.city,
            country: geo.country,
            device: userAgent?.substring(0, 80) || 'Unknown Device',
            time: new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })
        });
        await sendEmail(user.email, template.subject, `Suspicious login detected from ${geo.city}, ${geo.country}`, template.html);

        // Log event
        await SecurityEvent.create({
            type: 'suspicious_login',
            userId: user._id,
            storeId: user.storeId || null,
            ipAddress: ip,
            riskScore: 50,
            riskLevel: 'suspicious',
            metadata: { geo, userAgent: userAgent?.substring(0, 200), fingerprint },
            actionTaken: 'admin_alerted'
        });
    } catch (err) {
        console.error('Failed to send suspicious login alert:', err.message);
    }
};

// ═══════════════════════════════════════
// IP BLOCKING
// ═══════════════════════════════════════

export const blockIP = async (ip, reason, durationMinutes = 60, riskScore = 80) => {
    try {
        const cleanIP = ip?.replace('::ffff:', '') || '';
        if (!cleanIP || cleanIP === '127.0.0.1' || cleanIP === '::1') return; // Never block localhost

        const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

        await BlockedIP.findOneAndUpdate(
            { ipAddress: cleanIP },
            { ipAddress: cleanIP, reason, riskScore, expiresAt, blockedBy: 'system', blockedAt: new Date() },
            { upsert: true, new: true }
        );

        await SecurityEvent.create({
            type: 'ip_blocked',
            ipAddress: cleanIP,
            riskScore,
            riskLevel: 'critical',
            metadata: { reason, durationMinutes },
            actionTaken: 'ip_blocked'
        });

        // Log to SIEM (Real-time alerting)
        logSecurityThreat('IP_BLOCKED', { ip: cleanIP, reason, riskScore, durationMinutes });

        console.log(`🛡️ IP Blocked: ${cleanIP} for ${durationMinutes} minutes (${reason})`);

    } catch (err) {
        console.error('Failed to block IP:', err.message);
    }
};

export const isIPBlocked = async (ip) => {
    try {
        const cleanIP = ip?.replace('::ffff:', '') || '';
        const blocked = await BlockedIP.findOne({ ipAddress: cleanIP });
        if (!blocked) return { blocked: false };

        // Check expiry (TTL should handle this, but double-check)
        if (blocked.expiresAt && new Date() > blocked.expiresAt) {
            await BlockedIP.findByIdAndDelete(blocked._id);
            return { blocked: false };
        }

        return {
            blocked: true,
            reason: blocked.reason,
            expiresAt: blocked.expiresAt,
            remainingMs: blocked.expiresAt ? blocked.expiresAt.getTime() - Date.now() : 0
        };
    } catch (err) {
        console.error('IP block check failed:', err.message);
        return { blocked: false }; // Fail open to avoid blocking legitimate users
    }
};

// ═══════════════════════════════════════
// CUSTOM MATH CAPTCHA (FREE, NO API)
// ═══════════════════════════════════════

export const generateMathChallenge = () => {
    const operations = [
        { op: '+', fn: (a, b) => a + b },
        { op: '-', fn: (a, b) => a - b },
        { op: '×', fn: (a, b) => a * b }
    ];

    const { op, fn } = operations[Math.floor(Math.random() * operations.length)];
    let a, b;

    if (op === '×') {
        a = Math.floor(Math.random() * 10) + 2;  // 2-11
        b = Math.floor(Math.random() * 10) + 2;
    } else if (op === '-') {
        a = Math.floor(Math.random() * 50) + 10;  // 10-59
        b = Math.floor(Math.random() * a);          // Always positive result
    } else {
        a = Math.floor(Math.random() * 50) + 5;
        b = Math.floor(Math.random() * 50) + 5;
    }

    const answer = fn(a, b);
    const question = `${a} ${op} ${b} = ?`;

    // Sign the answer in a JWT so it can't be tampered with
    const token = jwt.sign(
        { answer, iat: Math.floor(Date.now() / 1000) },
        CAPTCHA_SECRET,
        { expiresIn: '5m' }
    );

    return { question, token };
};

export const verifyCaptcha = (token, userAnswer) => {
    try {
        const decoded = jwt.verify(token, CAPTCHA_SECRET);
        return parseInt(userAnswer, 10) === decoded.answer;
    } catch {
        return false; // Expired or tampered
    }
};

// ═══════════════════════════════════════
// ATTEMPTS REMAINING / CAPTCHA NEEDED
// ═══════════════════════════════════════

export const getAttemptsInfo = (user) => {
    const attempts = user.failedLoginAttempts || 0;
    const remaining = Math.max(MAX_ATTEMPTS - attempts, 0);
    const captchaRequired = attempts >= 3; // Require CAPTCHA after 3 failures

    return { attempts, remaining, captchaRequired };
};

export default {
    getGeoFromIP,
    getClientIP,
    recordLoginAttempt,
    checkAccountLock,
    incrementFailedAttempts,
    resetFailedAttempts,
    isNewDeviceOrIP,
    addKnownDeviceAndIP,
    sendSuspiciousLoginAlert,
    blockIP,
    isIPBlocked,
    generateMathChallenge,
    verifyCaptcha,
    getAttemptsInfo
};
