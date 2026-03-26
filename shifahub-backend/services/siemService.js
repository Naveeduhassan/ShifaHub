// services/siemService.js
import * as Sentry from "@sentry/node";

/**
 * Initialize SIEM (Security Information and Event Management)
 * Currently configured with Sentry for real-time error and security alerting.
 */
export const initSIEM = () => {
    if (process.env.SENTRY_DSN) {
        Sentry.init({
            dsn: process.env.SENTRY_DSN,
            tracesSampleRate: 1.0,
            environment: process.env.NODE_ENV || 'development'
        });
        console.log('🛡️ SIEM: Sentry monitoring initialized.');
    } else {
        console.warn('⚠️ SIEM Warning: SENTRY_DSN not found. Real-time alerts are disabled.');
    }
};

/**
 * Log a high-severity security event to the SIEM
 * @param {string} type - Event type (e.g., 'BRUTE_FORCE', 'NOSQL_INJECTION')
 * @param {object} details - Event details, IP, User, etc.
 */
export const logSecurityThreat = (type, details) => {
    console.error(`🚨 SECURITY THREAT [${type}]:`, details);

    if (process.env.SENTRY_DSN) {
        Sentry.withScope((scope) => {
            scope.setLevel("critical");
            scope.setTag("event_type", type);
            scope.setExtra("details", details);
            Sentry.captureMessage(`Security Threat: ${type}`);
        });
    }
};
