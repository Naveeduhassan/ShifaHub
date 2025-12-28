// src/components/common/ErrorBoundary.jsx
import React from 'react';
import { AlertTriangle, Home, RefreshCcw } from 'lucide-react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("ErrorBoundary caught an error", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
                    <div className="max-w-md w-full bg-white p-12 rounded-[3rem] shadow-2xl shadow-slate-200 border border-slate-100">
                        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-8">
                            <AlertTriangle className="text-red-500 w-10 h-10" />
                        </div>
                        <h1 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">Something went wrong</h1>
                        <p className="text-slate-500 font-bold mb-10 leading-relaxed">
                            We've encountered an unexpected error. Don't worry, your data is safe.
                        </p>

                        <div className="space-y-4">
                            <button
                                onClick={() => window.location.reload()}
                                className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10"
                            >
                                <RefreshCcw className="w-5 h-5" />
                                Try Refreshing
                            </button>
                            <a
                                href="/"
                                className="w-full bg-white text-slate-600 font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-50 border border-slate-200 transition-all"
                            >
                                <Home className="w-5 h-5" />
                                Back to Home
                            </a>
                        </div>

                        <div className="mt-8 pt-8 border-t border-slate-50">
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest leading-loose">
                                Error Detail: {this.state.error?.message || 'Unknown Error'}
                            </p>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
