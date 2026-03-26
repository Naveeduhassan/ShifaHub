/**
 * Custom security middleware to handle sanitization in Express 5.
 * Express 5 uses getters for properties like req.query, making them read-only for reassignment.
 * These functions mutate the objects instead of reassigning them.
 */

const sanitize = (obj) => {
    if (Array.isArray(obj)) {
        obj.forEach(item => sanitize(item));
    } else if (obj !== null && typeof obj === 'object') {
        for (const key in obj) {
            // Check for MongoDB operator injection ($ or .)
            if (key.includes('$') || key.includes('.')) {
                delete obj[key];
            } else {
                sanitize(obj[key]);
            }
        }
    }
};

/**
 * Middleware to protect against NoSQL Injection
 */
export const mongoSanitizeCustom = (req, res, next) => {
    try {
        if (req.body) sanitize(req.body);
        if (req.query) sanitize(req.query);
        if (req.params) sanitize(req.params);
    } catch (err) {
        console.error('mongoSanitizeCustom error:', err.message);
    }
    next();
};

/**
 * Simple middleware to strip HTML tags (XSS Prevention)
 */
export const xssCleanCustom = (req, res, next) => {
    const cleanSync = (obj) => {
        if (Array.isArray(obj)) {
            obj.forEach(item => cleanSync(item));
        } else if (obj !== null && typeof obj === 'object') {
            Object.keys(obj).forEach(key => {
                const value = obj[key];
                if (typeof value === 'string') {
                    // Strips HTML tags and script-like content
                    obj[key] = value
                        .replace(/<[^>]*>?/gm, '') // Remove HTML tags
                        .replace(/javascript:/gi, '') // Prevent javascript: links
                        .replace(/on\w+=/gi, ''); // Remove onEvent handlers
                } else {
                    cleanSync(value);
                }
            });
        }
    };

    try {
        if (req.body) cleanSync(req.body);
        if (req.query) cleanSync(req.query);
        if (req.params) cleanSync(req.params);
    } catch (err) {
        console.error('xssCleanCustom error:', err.message);
    }
    next();
};

/**
 * Custom CSRF Protection (Double Submit Cookie Pattern)
 * For SPAs, comparing a custom header to a cookie is a standard and effective pattern.
 */
export const csrfProtectionCustom = (req, res, next) => {
    // Skip GET, HEAD, OPTIONS
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    const csrfHeader = req.headers['x-csrf-token'];
    const csrfCookie = req.cookies['XSRF-TOKEN'];

    // Check if BOTH exist and MATCH
    // Note: Cookies are only available if cookie-parser is used (already present in ShifaHub)
    if (!csrfHeader || !csrfCookie || csrfHeader !== csrfCookie) {
        console.warn(`[CSRF Alert] Method: ${req.method}, Path: ${req.path}, Header: ${!!csrfHeader}, Cookie: ${!!csrfCookie}, Match: ${csrfHeader === csrfCookie}`);
        return res.status(403).json({
            msg: 'Security Alert: CSRF validation failed. Session may be compromised.',
            error: { code: 'CSRF_INVALID' }
        });
    }


    next();
};

