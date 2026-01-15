import React from 'react';
import { motion } from 'framer-motion';

/**
 * Reusable Skeleton component for ShifaHub.
 * Uses Framer Motion for a premium shimmering effect.
 */
const Skeleton = ({
    className = "",
    width,
    height,
    borderRadius = "1rem",
    circle = false
}) => {
    return (
        <div
            className={`relative overflow-hidden bg-slate-100 ${className}`}
            style={{
                width: width || '100%',
                height: height || '1rem',
                borderRadius: circle ? '50%' : borderRadius
            }}
        >
            {/* Shimmer Effect */}
            <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                style={{ willChange: 'transform', transform: 'translateZ(0)' }}
                animate={{
                    x: ['-100%', '100%']
                }}
                transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "linear"
                }}
            />
        </div>
    );
};

export default Skeleton;
