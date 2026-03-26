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

    // Check if token is expired
    const now = Date.now() / 1000;
    if (payload.exp && payload.exp < now) {
      localStorage.removeItem('token');
      return null;
    }

    return {
      id: payload.id,
      role: payload.role,
      storeId: payload.storeId,
      permissions: payload.permissions || [] // ✅ Include permissions
    };
  } catch (err) {
    console.error('Invalid token found', err);
    localStorage.removeItem('token');
    return null;
  }
};

export const isAuthenticated = () => !!getAuthData();

export const setToken = (token) => {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
};

export const logout = async () => {
  try {
    // Attempt to notify backend (optional, if server is down we still proceed)
    const token = getToken();
    if (token) {
      await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/logout`, {
        method: 'POST',
        headers: {
          'x-auth-token': token,
          'Content-Type': 'application/json'
        },
      });
    }
  } catch (err) {
    console.warn('Backend logout failed:', err.message);
  } finally {
    localStorage.removeItem('token');
    window.location.href = '/auth/login';
  }
};

