// src/hooks/useAuth.js
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export const useAuth = () => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        // Check for stored token and decode it
        const token = localStorage.getItem('token');

        if (token) {
            try {
                // Decode JWT token to get user data
                const auth = JSON.parse(atob(token.split('.')[1]));
                setUser({
                    id: auth.id || auth.userId,
                    name: auth.name,
                    email: auth.email,
                    role: auth.role,
                    storeId: auth.storeId,
                });
            } catch (error) {
                console.error('Error decoding token:', error);
                localStorage.removeItem('token');
            }
        }
        setLoading(false);
    }, []);

    const login = (token) => {
        localStorage.setItem('token', token);
        try {
            const auth = JSON.parse(atob(token.split('.')[1]));
            setUser({
                id: auth.id || auth.userId,
                name: auth.name,
                email: auth.email,
                role: auth.role,
                storeId: auth.storeId,
            });
        } catch (error) {
            console.error('Error decoding token:', error);
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
    };

    return {
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user,
    };
};

