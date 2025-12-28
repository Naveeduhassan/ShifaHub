// src/components/ui/Input.jsx
import React from 'react';

const Input = ({ 
    label, 
    id, 
    type = 'text', 
    value, 
    onChange, 
    required = false, 
    placeholder = '',
    error,
    ...props 
}) => {
    return (
        <div className="w-full">
            {label && (
                <label htmlFor={id} className="block text-sm font-bold text-gray-700 mb-2 ml-1">
                    {label}
                </label>
            )}
            <input
                id={id}
                type={type}
                value={value}
                onChange={onChange}
                required={required}
                placeholder={placeholder}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
                className={`w-full px-4 py-3 bg-gray-50 border ${
                    error ? 'border-red-500' : 'border-gray-200'
                } rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-gray-900 placeholder:text-gray-400 shadow-sm`}
                {...props}
            />
            {error && (
                <p id={`${id}-error`} className="mt-1 text-sm text-red-600 font-medium">
                    {error}
                </p>
            )}
        </div>
    );
};

export default Input;