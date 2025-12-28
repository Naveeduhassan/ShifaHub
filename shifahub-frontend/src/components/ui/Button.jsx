// src/components/ui/Button.jsx
import React from 'react';

const Button = ({
    children,
    onClick,
    type = 'button',
    variant = 'primary',
    disabled = false,
    className = '',
    loading = false
}) => {
    const base = "px-6 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 active:scale-95 disabled:scale-100 disabled:opacity-50";

    const variants = {
        primary: "bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-600/20",
        secondary: "bg-sky-500 text-white hover:bg-sky-600 shadow-lg shadow-sky-500/20",
        outline: "border border-gray-200 text-gray-700 hover:bg-gray-50",
        danger: "bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/20"
    };

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled || loading}
            className={`${base} ${variants[variant]} ${className}`}
        >
            {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : children}
        </button>
    );
};

export default Button;