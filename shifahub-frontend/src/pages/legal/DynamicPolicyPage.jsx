import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../utils/axios';
import LegalLayout from './LegalLayout';
import { motion } from 'framer-motion';

const DynamicPolicyPage = ({ type, defaultTitle }) => {
    const { data: policy, isLoading, error } = useQuery({
        queryKey: ['policy', type],
        queryFn: async () => {
            const res = await api.get(`/legal/${type}`);
            return res.data;
        }
    });

    if (isLoading) {
        return (
            <LegalLayout title={defaultTitle} lastUpdated="...">
                <div className="space-y-4 animate-pulse">
                    <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                    <div className="h-4 bg-slate-100 rounded w-5/6"></div>
                    <div className="h-32 bg-slate-50 rounded-3xl mt-8"></div>
                </div>
            </LegalLayout>
        );
    }

    if (error) {
        return (
            <LegalLayout title={defaultTitle} lastUpdated="N/A">
                <div className="p-8 bg-red-50 rounded-3xl border border-red-100 text-red-600 text-center font-bold">
                    Failed to load policy content. Please try again later.
                </div>
            </LegalLayout>
        );
    }

    return (
        <LegalLayout
            title={policy.title}
            lastUpdated={new Date(policy.lastUpdated).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            })}
        >
            <div
                className="dynamic-legal-content prose prose-slate max-w-none"
                dangerouslySetInnerHTML={{ __html: policy.content }}
            />
        </LegalLayout>
    );
};

export default DynamicPolicyPage;
