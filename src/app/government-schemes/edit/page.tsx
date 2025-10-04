"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import Layout from "../../../components/Layout";
import { buildApiUrl, getAuthHeadersWithoutContentType, API_CONFIG } from "../../../constants/api";

// Types
interface SchemeFormData {
    scheme_name: string;
    details: string;
    benefits?: string;
    eligibility?: string;
    application_process?: string;
    documents_required?: string;
    clear_source_of_information: string;
    disclaimer: string;
    lang: 'hi' | 'en' | 'mr';
}

interface GovernmentScheme extends SchemeFormData {
    _id: string;
    createdAt: string;
    updatedAt: string;
}

function EditGovernmentSchemeContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const schemeId = searchParams.get('id');
    
    const [loading, setLoading] = useState(false);
    const [fetchLoading, setFetchLoading] = useState(true);
    const [formData, setFormData] = useState<SchemeFormData>({
        scheme_name: '',
        details: '',
        benefits: '',
        eligibility: '',
        application_process: '',
        documents_required: '',
        clear_source_of_information: '',
        disclaimer: '',
        lang: 'en'
    });

    // Get token from cookies
    const getTokenFromCookies = () => {
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'token') {
                return value;
            }
        }
        return null;
    };

    // Fetch scheme details
    const fetchSchemeDetails = useCallback(async () => {
        if (!schemeId) {
            alert('Scheme ID is required');
            router.push('/government-schemes');
            return;
        }

        try {
            setFetchLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push('/login');
                return;
            }

            // Get all schemes and find the one with matching ID
            const response = await axios.get(
                buildApiUrl(API_CONFIG.ENDPOINTS.GOVT_SCHEMES_GET_ALL),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data && response.data.data) {
                const scheme = response.data.data.find((s: GovernmentScheme) => s._id === schemeId);
                
                if (scheme) {
                    setFormData({
                        scheme_name: scheme.scheme_name || '',
                        details: scheme.details || '',
                        benefits: scheme.benefits || '',
                        eligibility: scheme.eligibility || '',
                        application_process: scheme.application_process || '',
                        documents_required: scheme.documents_required || '',
                        clear_source_of_information: scheme.clear_source_of_information || '',
                        disclaimer: scheme.disclaimer || '',
                        lang: scheme.lang || 'en'
                    });
                } else {
                    alert('Scheme not found');
                    router.push('/government-schemes');
                }
            }
        } catch (error) {
            console.error("Error fetching scheme details:", error);
            alert("Error fetching scheme details. Please try again.");
            router.push('/government-schemes');
        } finally {
            setFetchLoading(false);
        }
    }, [schemeId, router]);

    useEffect(() => {
        fetchSchemeDetails();
    }, [fetchSchemeDetails]);

    // Handle input change
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle form submission
    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Validate required fields
        if (!formData.scheme_name || !formData.details || !formData.clear_source_of_information || !formData.disclaimer || !formData.lang) {
            alert('Please fill all required fields');
            return;
        }

        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push('/login');
                return;
            }

            if (!schemeId) {
                alert("Scheme ID is required");
                router.push('/government-schemes');
                return;
            }

            const response = await axios.put(
                buildApiUrl(API_CONFIG.ENDPOINTS.GOVT_SCHEMES_UPDATE, { id: schemeId }),
                formData,
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            if (response.data && response.data.message) {
                alert('Government scheme updated successfully!');
                router.push('/government-schemes');
            }
        } catch (error) {
            console.error("Error updating government scheme:", error);
            alert("Error updating government scheme. Please try again.");
        } finally {
            setLoading(false);
        }
    }, [formData, schemeId, router]);

    // Handle back navigation
    const handleBack = () => {
        router.push('/government-schemes');
    };

    if (fetchLoading) {
        return (
            <Layout>
                <div className="p-6 flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        <p className="mt-4 text-gray-500">Loading scheme details...</p>
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="p-6">
                {/* Header with Back Button */}
                <div className="mb-6">
                    <button
                        onClick={handleBack}
                        className="flex items-center text-blue-600 hover:text-blue-800 font-medium mb-4"
                    >
                        <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Government Schemes
                    </button>
                    
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-4">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            Edit Government Scheme
                        </h1>
                        <p className="text-gray-600">
                            Update the government scheme information
                        </p>
                    </div>
                </div>

                {/* Form */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Language Selection - Required */}
                        <div>
                            <label htmlFor="lang" className="block text-sm font-medium text-gray-700 mb-2">
                                Language <span className="text-red-500">*</span>
                            </label>
                            <select
                                id="lang"
                                name="lang"
                                value={formData.lang}
                                onChange={handleInputChange}
                                required
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                            >
                                <option value="en">English</option>
                                <option value="hi">Hindi</option>
                                <option value="mr">Marathi</option>
                            </select>
                        </div>

                        {/* Scheme Name - Required */}
                        <div>
                            <label htmlFor="scheme_name" className="block text-sm font-medium text-gray-700 mb-2">
                                Scheme Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="scheme_name"
                                name="scheme_name"
                                value={formData.scheme_name}
                                onChange={handleInputChange}
                                required
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter scheme name"
                            />
                        </div>

                        {/* Details - Required */}
                        <div>
                            <label htmlFor="details" className="block text-sm font-medium text-gray-700 mb-2">
                                Details <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                id="details"
                                name="details"
                                value={formData.details}
                                onChange={handleInputChange}
                                required
                                rows={4}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter detailed description of the scheme"
                            />
                        </div>

                        {/* Benefits - Optional */}
                        <div>
                            <label htmlFor="benefits" className="block text-sm font-medium text-gray-700 mb-2">
                                Benefits
                            </label>
                            <textarea
                                id="benefits"
                                name="benefits"
                                value={formData.benefits}
                                onChange={handleInputChange}
                                rows={3}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter benefits of the scheme"
                            />
                        </div>

                        {/* Eligibility - Optional */}
                        <div>
                            <label htmlFor="eligibility" className="block text-sm font-medium text-gray-700 mb-2">
                                Eligibility
                            </label>
                            <textarea
                                id="eligibility"
                                name="eligibility"
                                value={formData.eligibility}
                                onChange={handleInputChange}
                                rows={3}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter eligibility criteria"
                            />
                        </div>

                        {/* Application Process - Optional */}
                        <div>
                            <label htmlFor="application_process" className="block text-sm font-medium text-gray-700 mb-2">
                                Application Process
                            </label>
                            <textarea
                                id="application_process"
                                name="application_process"
                                value={formData.application_process}
                                onChange={handleInputChange}
                                rows={3}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter application process details"
                            />
                        </div>

                        {/* Documents Required - Optional */}
                        <div>
                            <label htmlFor="documents_required" className="block text-sm font-medium text-gray-700 mb-2">
                                Documents Required
                            </label>
                            <textarea
                                id="documents_required"
                                name="documents_required"
                                value={formData.documents_required}
                                onChange={handleInputChange}
                                rows={3}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter required documents"
                            />
                        </div>

                        {/* Clear Source of Information - Required */}
                        <div>
                            <label htmlFor="clear_source_of_information" className="block text-sm font-medium text-gray-700 mb-2">
                                Source of Information <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="url"
                                id="clear_source_of_information"
                                name="clear_source_of_information"
                                value={formData.clear_source_of_information}
                                onChange={handleInputChange}
                                required
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter official government website URL"
                            />
                        </div>

                        {/* Disclaimer - Required */}
                        <div>
                            <label htmlFor="disclaimer" className="block text-sm font-medium text-gray-700 mb-2">
                                Disclaimer <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                id="disclaimer"
                                name="disclaimer"
                                value={formData.disclaimer}
                                onChange={handleInputChange}
                                required
                                rows={3}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                                placeholder="Enter disclaimer text"
                            />
                        </div>

                        {/* Form Actions */}
                        <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                            >
                                {loading ? (
                                    <div className="flex items-center">
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Updating...
                                    </div>
                                ) : (
                                    'Update Scheme'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </Layout>
    );
}

export default function EditGovernmentScheme() {
    return (
        <Suspense fallback={
            <Layout>
                <div className="p-6 flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        <p className="mt-4 text-gray-500">Loading...</p>
                    </div>
                </div>
            </Layout>
        }>
            <EditGovernmentSchemeContent />
        </Suspense>
    );
}
