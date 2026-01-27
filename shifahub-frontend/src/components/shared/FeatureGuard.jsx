import React from 'react';
import { useSubscription } from '../../hooks/useSubscription';
import { Lock } from 'lucide-react';

/**
 * FeatureGuard Component
 * Wraps UI elements that require a specific SaaS feature flag.
 */
const FeatureGuard = ({ feature, children, fallback = null, showPlaceholder = false }) => {
    const { checkFeature, isLoading } = useSubscription();

    if (isLoading) return null;

    const hasAccess = checkFeature(feature);

    if (hasAccess) {
        return <>{children}</>;
    }

    if (showPlaceholder) {
        return (
            <div className="p-8 border-2 border-dashed border-slate-100 rounded-[2rem] bg-slate-50/50 flex flex-col items-center justify-center text-center space-y-4">
                <div className="p-3 bg-white rounded-2xl shadow-sm text-slate-300">
                    <Lock className="w-6 h-6" />
                </div>
                <div>
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none mb-2">Premium Feature</h4>
                    <p className="text-xs text-slate-400 font-medium max-w-[200px] mx-auto">
                        The '{feature.replace('_', ' ')}' module is not included in your current plan.
                    </p>
                </div>
                <button className="text-[10px] font-black uppercase tracking-widest text-shifa-blue hover:underline">
                    Upgrade Plan
                </button>
            </div>
        );
    }

    return fallback;
};

export default FeatureGuard;
