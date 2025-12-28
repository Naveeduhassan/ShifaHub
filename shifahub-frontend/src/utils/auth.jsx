// src/utils/auth.js
export const getToken = () => localStorage.getItem('token');

/**
 * Returns decoded JWT payload (id, role, storeId) from localStorage token.
 * Returns null if token is expired or invalid.
 */
export const getAuthData = () => {
    const token = getToken();
    if (!token) return null;

    try {
        const payloadBuffer = token.split('.')[1];
        const payload = JSON.parse(atob(payloadBuffer));
        
        // ✅ Check if token is expired
        const now = Date.now() / 1000;
        if (payload.exp && payload.exp < now) {
            localStorage.removeItem('token');
            return null;
        }
        
        return {
            id: payload.id,
            role: payload.role,
            storeId: payload.storeId,
        };
    } catch (err) {
        console.error('Invalid token found', err);
        localStorage.removeItem('token');
        return null;
    }
};

export const isAuthenticated = () => !!getAuthData();

export const logout = () => {
    localStorage.removeItem('token');
    window.location.href = '/auth/login';
};