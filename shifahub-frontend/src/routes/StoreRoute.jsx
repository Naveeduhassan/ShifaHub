// src/routes/StoreRoute.jsx
import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../utils/axios';
import { getAuthData } from '../utils/auth';

const StoreRoute = ({ children }) => {
    const auth = getAuthData();
    const location = useLocation();

    // Fetch subscription status
    const { data: subData, isLoading } = useQuery({
        queryKey: ['check-subscription-status'],
        queryFn: async () => {
            try {
                const res = await api.get('/subscription/my-subscription');
                return res.data;
            } catch (error) {
                return null;
            }
        },
        enabled: !!auth && ['owner', 'staff'].includes(auth.role),
        retry: false
    });

    if (!auth) {
        return <Navigate to="/auth/login" replace />;
    }

    if (auth.role === 'superAdmin') {
        return <Navigate to="/admin/stores" replace />;
    }

    if (!['owner', 'staff'].includes(auth.role)) {
        return <Navigate to="/auth/login" replace />;
    }

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-8 h-8 border-4 border-shifa-blue border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    // Check subscription status
    // API returns { subscription: null, status: 'trial' } if no active subscription found but trial is valid
    // OR { subscription: {...}, status: 'active' }
    const status = subData?.status;
    const isSubscriptionValid = status === 'active' ||
        status === 'grace_period' ||
        status === 'trial' ||
        status === 'pending';

    // Allowed paths when subscription is invalid
    // We must allow the subscription page itself so they can pay
    const isSubscriptionPage = location.pathname.includes('/dashboard/subscription');

    if (!isSubscriptionValid && !isSubscriptionPage) {
        // If subscription is not valid and user is NOT on subscription page, redirect them
        return <Navigate to="/dashboard/subscription" replace />;
    }

    return children;
};

export default StoreRoute;