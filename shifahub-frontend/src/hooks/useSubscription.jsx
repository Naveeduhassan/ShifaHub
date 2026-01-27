import { useQuery } from '@tanstack/react-query';
import api from '../utils/axios';

/**
 * Hook to manage and check store subscription and feature flags.
 */
export const useSubscription = () => {
    const { data: store, isLoading } = useQuery({
        queryKey: ['my-store-subscription'],
        queryFn: async () => {
            const res = await api.get('/store/me');
            return res.data;
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
    });

    const checkFeature = (featureKey) => {
        if (!store) return false;

        // Owner/Admin override (optional)
        // if (store.ownerId === currentUser.id) return true;

        const planFeatures = store.subscriptionId?.planId?.featureKeys || [];
        const customFeatures = store.enabledFeatures || [];

        return planFeatures.includes(featureKey) || customFeatures.includes(featureKey);
    };

    const isExpired = store?.subscriptionStatus === 'expired';
    const isBlocked = store?.isBlocked || store?.subscriptionStatus === 'blocked';
    const isTrial = store?.subscriptionStatus === 'trial';

    return {
        store,
        isLoading,
        checkFeature,
        isExpired,
        isBlocked,
        isTrial,
        planName: store?.subscriptionId?.planId?.name || 'Manual/Trial',
        expiryDate: store?.subscriptionExpiryDate
    };
};
