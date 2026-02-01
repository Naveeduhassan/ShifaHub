// src/components/shared/BarcodeScanner.jsx
import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, Camera, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const BarcodeScanner = ({ onScan, onClose, isRtl, mode = 'standard' }) => {
    const [scanner, setScanner] = useState(null);

    useEffect(() => {
        const isPro = mode === 'pro';
        const qrScanner = new Html5QrcodeScanner("reader", {
            fps: isPro ? 25 : 10,
            qrbox: isPro ? { width: 320, height: 320 } : { width: 250, height: 250 },
            rememberLastUsedCamera: true,
            supportedScanTypes: [0, 1] // Handle both Barcode and QR
        });

        qrScanner.render((decodedText) => {
            qrScanner.clear(); // Stop scanning once result found
            onScan(decodedText);
            onClose();
        }, (error) => {
            // Silence silent scanning errors
        });

        setScanner(qrScanner);

        return () => {
            if (qrScanner) {
                qrScanner.clear().catch(err => console.error("Failed to clear scanner", err));
            }
        };
    }, []);

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                />

                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className="bg-white w-full max-w-lg rounded-[2.5rem] overflow-hidden shadow-2xl relative z-10"
                >
                    <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-shifa-blue/10 rounded-xl flex items-center justify-center">
                                <Zap className="w-5 h-5 text-shifa-blue" />
                            </div>
                            <div>
                                <h3 className="font-black text-slate-800">{isRtl ? 'اسکینر' : 'Pro Scanner'}</h3>
                                <p className="text-[10px] text-shifa-blue font-bold uppercase tracking-widest leading-none mt-1">
                                    {isRtl ? 'بار کوڈ یا کیو آر اسکین کریں' : 'Scan Barcode or QR'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-3 bg-slate-50 text-slate-400 hover:text-slate-600 rounded-2xl transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-8">
                        <div id="reader" className="overflow-hidden rounded-3xl border-2 border-slate-100 bg-slate-50" />

                        <div className="mt-8 p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-start gap-3">
                            <Camera className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                            <p className="text-xs text-blue-700 font-medium leading-relaxed">
                                {isRtl
                                    ? 'براہ کرم میڈیسن کے بارکوڈ یا رسید کے کیو آر کوڈ کو کیمرے کے سامنے لائیں۔ اس بات کو یقینی بنائیں کہ روشنی بہتر ہے۔'
                                    : 'Please point your camera at the medicine barcode or invoice QR code. Ensure good lighting for fast results.'}
                            </p>
                        </div>
                    </div>

                    <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
                        <span className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">
                            ShifaHub Intelligent Vision
                        </span>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default BarcodeScanner;
