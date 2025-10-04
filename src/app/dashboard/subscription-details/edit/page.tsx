"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import Layout from "../../../../components/Layout";
import { buildApiUrl, getAuthHeaders, getAuthHeadersWithoutContentType, API_CONFIG } from "../../../../constants/api";

interface UpdateSubscriptionData {
    shg_group_id: string;
    starts_on: string;
    ends_on: string;
    amount: number;
    remarks: string;
}

interface Subscription {
    _id: string;
    shg_group_id: {
        _id: string;
        name: string;
        code: string;
    };
    starts_on: string;
    ends_on: string;
    amount: number;
    is_free_trail: boolean;
    remarks: string;
    createdAt: string;
    updatedAt: string;
}

interface UpdateSubscriptionResponse {
    message: string;
    data: Subscription;
}

function EditSubscriptionContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [formData, setFormData] = useState<UpdateSubscriptionData>({
        shg_group_id: "",
        starts_on: "",
        ends_on: "",
        amount: 0,
        remarks: ""
    });
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [errors, setErrors] = useState<Partial<Record<keyof UpdateSubscriptionData, string>>>({});
    const [groupName, setGroupName] = useState("");
    const [groupCode, setGroupCode] = useState("");
    const [subscriptionId, setSubscriptionId] = useState("");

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

    // Fetch subscription data to pre-fill the form
    const fetchSubscriptionData = useCallback(async (id: string) => {
        try {
            setFetching(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push("/login");
                return;
            }

            // We need to get the subscription data from the subscription details API
            // Since we don't have a direct get-by-id endpoint, we'll use the group endpoint
            const groupId = searchParams.get('groupId');
            if (groupId) {
                const response = await axios.get(
                    buildApiUrl(API_CONFIG.ENDPOINTS.SUBSCRIPTION_GET_BY_GROUP, { shg_group_id: groupId }),
                    {
                        headers: getAuthHeadersWithoutContentType(token)
                    }
                );

                if (response.data && response.data.data) {
                    const subscription = response.data.data.find((sub: Subscription) => sub._id === id);
                    if (subscription) {
                        setFormData({
                            shg_group_id: subscription.shg_group_id._id,
                            starts_on: subscription.starts_on.split('T')[0], // Convert to YYYY-MM-DD format
                            ends_on: subscription.ends_on.split('T')[0], // Convert to YYYY-MM-DD format
                            amount: subscription.amount,
                            remarks: subscription.remarks
                        });
                    }
                }
            }
        } catch (error) {
            console.error("Error fetching subscription data:", error);
            alert("Error fetching subscription data. Please try again.");
        } finally {
            setFetching(false);
        }
    }, [router, searchParams]);

    useEffect(() => {
        const id = searchParams.get('id');
        const name = searchParams.get('groupName');
        const code = searchParams.get('groupCode');

        if (id) {
            setSubscriptionId(id);
            setGroupName(name || "");
            setGroupCode(code || "");
            fetchSubscriptionData(id);
        } else {
            router.push("/dashboard");
        }
    }, [searchParams, router, fetchSubscriptionData]);

    // Handle input changes
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'amount' ? parseFloat(value) || 0 : value
        }));
        
        // Clear error when user starts typing
        if (errors[name as keyof UpdateSubscriptionData]) {
            setErrors(prev => ({
                ...prev,
                [name]: undefined
            }));
        }
    };

    // Validate form
    const validateForm = (): boolean => {
        const newErrors: Partial<Record<keyof UpdateSubscriptionData, string>> = {};

        if (!formData.starts_on) {
            newErrors.starts_on = "Start date is required";
        }

        if (!formData.ends_on) {
            newErrors.ends_on = "End date is required";
        }

        if (formData.starts_on && formData.ends_on) {
            const startDate = new Date(formData.starts_on);
            const endDate = new Date(formData.ends_on);
            if (endDate <= startDate) {
                newErrors.ends_on = "End date must be after start date";
            }
        }

        if (formData.amount <= 0) {
            newErrors.amount = "Amount must be greater than 0";
        }

        if (!formData.remarks.trim()) {
            newErrors.remarks = "Remarks are required";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!validateForm()) {
            return;
        }

        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push("/login");
                return;
            }

            const response = await axios.put<UpdateSubscriptionResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.SUBSCRIPTION_UPDATE, { id: subscriptionId }),
                formData,
                {
                    headers: getAuthHeaders(token)
                }
            );

            if (response.data.message === "Subscription updated successfully") {
                alert("Subscription updated successfully!");
                // Navigate back to subscription details page
                router.push(`/dashboard/subscription-details?groupId=${formData.shg_group_id}&groupName=${encodeURIComponent(groupName)}&groupCode=${encodeURIComponent(groupCode)}`);
            }
        } catch (error: unknown) {
            console.error("Error updating subscription:", error);
            if (error && typeof error === 'object' && 'response' in error) {
                const axiosError = error as { response?: { data?: { message?: string } } };
                if (axiosError.response?.data?.message) {
                    alert(`Error: ${axiosError.response.data.message}`);
                } else {
                    alert("Error updating subscription. Please try again.");
                }
            } else {
                alert("Error updating subscription. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    // Handle cancel
    const handleCancel = () => {
        router.push(`/dashboard/subscription-details?groupId=${formData.shg_group_id}&groupName=${encodeURIComponent(groupName)}&groupCode=${encodeURIComponent(groupCode)}`);
    };

    if (fetching) {
        return (
            <Layout>
                <div className="p-6">
                    <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        <p className="mt-2 text-gray-500">Loading subscription data...</p>
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="p-6">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 mb-2">
                                Edit Subscription
                            </h1>
                            <p className="text-gray-600">
                                {groupName && groupCode && `${groupName} (${groupCode})`}
                            </p>
                        </div>
                        <button
                            onClick={handleCancel}
                            className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors duration-200 flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                            Back to Subscription Details
                        </button>
                    </div>
                </div>

                {/* Form */}
                <div className="max-w-2xl">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <h2 className="text-lg font-semibold text-gray-900 mb-6">Subscription Information</h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Start Date */}
                                <div>
                                    <label htmlFor="starts_on" className="block text-sm font-medium text-gray-700 mb-2">
                                        Start Date *
                                    </label>
                                    <input
                                        type="date"
                                        id="starts_on"
                                        name="starts_on"
                                        value={formData.starts_on}
                                        onChange={handleInputChange}
                                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 ${
                                            errors.starts_on ? 'border-red-500' : 'border-gray-300'
                                        }`}
                                    />
                                    {errors.starts_on && (
                                        <p className="mt-1 text-sm text-red-600">{errors.starts_on}</p>
                                    )}
                                </div>

                                {/* End Date */}
                                <div>
                                    <label htmlFor="ends_on" className="block text-sm font-medium text-gray-700 mb-2">
                                        End Date *
                                    </label>
                                    <input
                                        type="date"
                                        id="ends_on"
                                        name="ends_on"
                                        value={formData.ends_on}
                                        onChange={handleInputChange}
                                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 ${
                                            errors.ends_on ? 'border-red-500' : 'border-gray-300'
                                        }`}
                                    />
                                    {errors.ends_on && (
                                        <p className="mt-1 text-sm text-red-600">{errors.ends_on}</p>
                                    )}
                                </div>

                                {/* Amount */}
                                <div>
                                    <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
                                        Amount (₹) *
                                    </label>
                                    <input
                                        type="number"
                                        id="amount"
                                        name="amount"
                                        value={formData.amount}
                                        onChange={handleInputChange}
                                        min="0"
                                        step="0.01"
                                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500 ${
                                            errors.amount ? 'border-red-500' : 'border-gray-300'
                                        }`}
                                        placeholder="Enter subscription amount"
                                    />
                                    {errors.amount && (
                                        <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
                                    )}
                                </div>

                                {/* Remarks */}
                                <div className="md:col-span-2">
                                    <label htmlFor="remarks" className="block text-sm font-medium text-gray-700 mb-2">
                                        Remarks *
                                    </label>
                                    <textarea
                                        id="remarks"
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        rows={3}
                                        className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500 ${
                                            errors.remarks ? 'border-red-500' : 'border-gray-300'
                                        }`}
                                        placeholder="Enter subscription remarks"
                                    />
                                    {errors.remarks && (
                                        <p className="mt-1 text-sm text-red-600">{errors.remarks}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Form Actions */}
                        <div className="flex justify-end gap-4">
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors duration-200"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {loading && (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                )}
                                {loading ? 'Updating...' : 'Update Subscription'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </Layout>
    );
}

export default function EditSubscription() {
    return (
        <Suspense fallback={
            <Layout>
                <div className="p-6">
                    <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        <p className="mt-2 text-gray-500">Loading...</p>
                    </div>
                </div>
            </Layout>
        }>
            <EditSubscriptionContent />
        </Suspense>
    );
}
