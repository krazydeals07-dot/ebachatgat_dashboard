"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DataTable from "react-data-table-component";
import axios from "axios";
import Layout from "../../../components/Layout";
import { buildApiUrl, getAuthHeadersWithoutContentType, API_CONFIG } from "../../../constants/api";

// Types
interface SHGGroup {
    _id: string;
    name: string;
    code: string;
}

interface Subscription {
    _id: string;
    shg_group_id: SHGGroup;
    starts_on: string;
    ends_on: string;
    amount: number;
    is_free_trail: boolean;
    remarks: string;
    createdAt: string;
    updatedAt: string;
}

interface President {
    _id: string;
    shg_group_id: string;
    name: string;
    role: string;
    deposit_amount: number;
    joining_date: string;
    mobile_no: string;
    email: string;
    is_completed_yn: boolean;
    iv: string;
    createdAt: string;
    updatedAt: string;
}

interface SubscriptionApiResponse {
    message: string;
    count: number;
    data: Subscription[];
    president: President;
}

function SubscriptionDetailsContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [president, setPresident] = useState<President | null>(null);
    const [loading, setLoading] = useState(true);
    const [groupName, setGroupName] = useState("");
    const [groupCode, setGroupCode] = useState("");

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

    // Fetch subscription details
    const fetchSubscriptionDetails = useCallback(async (groupId: string) => {
        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push("/login");
                return;
            }

            const response = await axios.get<SubscriptionApiResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.SUBSCRIPTION_GET_BY_GROUP, { shg_group_id: groupId }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data) {
                setSubscriptions(response.data.data);
                setPresident(response.data.president);
            }
        } catch (error) {
            console.error("Error fetching subscription details:", error);
            alert("Error fetching subscription details. Please check your authentication.");
        } finally {
            setLoading(false);
        }
    }, [router]);

    // Handle delete subscription
    const handleDeleteSubscription = async (subscriptionId: string) => {
        // Show confirmation dialog
        const confirmed = window.confirm(
            "Are you sure you want to delete this subscription? This action cannot be undone."
        );

        if (!confirmed) {
            return;
        }

        try {
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push("/login");
                return;
            }

            const response = await axios.delete(
                buildApiUrl(API_CONFIG.ENDPOINTS.SUBSCRIPTION_DELETE, { id: subscriptionId }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data.message === "Subscription deleted successfully") {
                alert("Subscription deleted successfully!");
                // Refresh the subscription data
                const groupId = searchParams.get('groupId');
                if (groupId) {
                    fetchSubscriptionDetails(groupId);
                }
            }
        } catch (error: unknown) {
            console.error("Error deleting subscription:", error);
            if (error && typeof error === 'object' && 'response' in error) {
                const axiosError = error as { response?: { data?: { message?: string } } };
                if (axiosError.response?.data?.message) {
                    alert(`Error: ${axiosError.response.data.message}`);
                } else {
                    alert("Error deleting subscription. Please try again.");
                }
            } else {
                alert("Error deleting subscription. Please try again.");
            }
        }
    };

    useEffect(() => {
        const groupId = searchParams.get('groupId');
        const name = searchParams.get('groupName');
        const code = searchParams.get('groupCode');

        if (groupId) {
            setGroupName(name || "");
            setGroupCode(code || "");
            fetchSubscriptionDetails(groupId);
        } else {
            router.push("/dashboard");
        }
    }, [searchParams, fetchSubscriptionDetails, router]);

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN');
    };

    // Format currency
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    };

    // Table columns
    const columns = [
        {
            name: 'Subscription ID',
            selector: (row: Subscription) => row._id,
            sortable: true,
            width: '220px',
        },
        // {
        //     name: 'Group Name',
        //     selector: (row: Subscription) => row.shg_group_id.name,
        //     sortable: true,
        //     width: '200px',
        // },
        // {
        //     name: 'Group Code',
        //     selector: (row: Subscription) => row.shg_group_id.code,
        //     sortable: true,
        //     width: '150px',
        // },
        {
            name: 'Start Date',
            selector: (row: Subscription) => formatDate(row.starts_on),
            sortable: true,
            width: '120px',
        },
        {
            name: 'End Date',
            selector: (row: Subscription) => formatDate(row.ends_on),
            sortable: true,
            width: '120px',
        },
        {
            name: 'Amount',
            selector: (row: Subscription) => row.amount,
            sortable: true,
            width: '120px',
            cell: (row: Subscription) => (
                <span className="font-medium text-green-600">
                    {formatCurrency(row.amount)}
                </span>
            ),
        },
        {
            name: 'Free Trial',
            selector: (row: Subscription) => row.is_free_trail ? 'Yes' : 'No',
            sortable: true,
            width: '150px',
            cell: (row: Subscription) => (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    row.is_free_trail 
                        ? 'bg-blue-100 text-blue-800' 
                        : 'bg-gray-100 text-gray-800'
                }`}>
                    {row.is_free_trail ? 'Yes' : 'No'}
                </span>
            ),
        },
        {
            name: 'Remarks',
            selector: (row: Subscription) => row.remarks,
            sortable: true,
            width: '250px',
            cell: (row: Subscription) => (
                <div className="max-h-20 overflow-y-auto text-sm">
                    {row.remarks || 'No remarks'}
                </div>
            ),
        },
        {
            name: 'Created At',
            selector: (row: Subscription) => formatDate(row.createdAt),
            sortable: true,
            width: '140px',
        },
        {
            name: 'Actions',
            selector: () => '',
            sortable: false,
            width: '150px',
            cell: (row: Subscription) => (
                <div className="flex gap-2">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            const groupId = searchParams.get('groupId');
                            const groupName = searchParams.get('groupName');
                            const groupCode = searchParams.get('groupCode');
                            router.push(`/dashboard/subscription-details/edit?id=${row._id}&groupId=${groupId}&groupName=${encodeURIComponent(groupName || '')}&groupCode=${encodeURIComponent(groupCode || '')}`);
                        }}
                        className="px-3 py-1 bg-blue-500 text-white text-xs rounded-md hover:bg-blue-600 transition-colors duration-200 flex items-center gap-1"
                    >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSubscription(row._id);
                        }}
                        className="px-3 py-1 bg-red-500 text-white text-xs rounded-md hover:bg-red-600 transition-colors duration-200 flex items-center gap-1"
                    >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete
                    </button>
                </div>
            ),
        },
    ];

    // Custom styles for the table
    const customStyles = {
        headRow: {
            style: {
                backgroundColor: '#f8fafc',
                borderBottomWidth: '1px',
                borderBottomColor: '#e2e8f0',
                borderBottomStyle: 'solid' as const,
                minHeight: '52px',
            },
        },
        headCells: {
            style: {
                fontSize: '14px',
                fontWeight: '600',
                color: '#374151',
                paddingLeft: '16px',
                paddingRight: '16px',
            },
        },
        rows: {
            style: {
                fontSize: '14px',
                color: '#374151',
                backgroundColor: '#ffffff',
                minHeight: '48px',
            },
        },
        cells: {
            style: {
                paddingLeft: '16px',
                paddingRight: '16px',
            },
        },
    };

    return (
        <Layout>
            <div className="p-6">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 mb-2">
                                Subscription Details
                            </h1>
                            <p className="text-gray-600">
                                {groupName && groupCode && `${groupName} (${groupCode})`}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    const groupId = searchParams.get('groupId');
                                    const groupName = searchParams.get('groupName');
                                    const groupCode = searchParams.get('groupCode');
                                    router.push(`/dashboard/subscription-details/create?groupId=${groupId}&groupName=${encodeURIComponent(groupName || '')}&groupCode=${encodeURIComponent(groupCode || '')}`);
                                }}
                                className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 transition-colors duration-200 flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Create Subscription
                            </button>
                            <button
                                onClick={() => router.push("/dashboard")}
                                className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors duration-200 flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                Back to Dashboard
                            </button>
                        </div>
                    </div>
                </div>

                {/* President Information Card */}
                {president && (
                    <div className="mb-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Group President Information</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                                <label className="text-sm font-medium text-gray-500">Name</label>
                                <p className="text-sm text-gray-900">{president.name}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Mobile</label>
                                <p className="text-sm text-gray-900">{president.mobile_no}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Email</label>
                                <p className="text-sm text-gray-900">{president.email || 'N/A'}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Deposit Amount</label>
                                <p className="text-sm text-gray-900 font-medium text-green-600">
                                    {formatCurrency(president.deposit_amount)}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Subscription Table */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={subscriptions}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 20, 30, 50]}
                        progressPending={loading}
                        customStyles={customStyles}
                        highlightOnHover
                        responsive
                        striped
                        noDataComponent={
                            <div className="text-center py-8">
                                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p className="text-gray-500 mt-2">No subscription details found for this group</p>
                            </div>
                        }
                        progressComponent={
                            <div className="text-center py-8">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <p className="mt-2 text-gray-500">Loading subscription details...</p>
                            </div>
                        }
                    />
                </div>
            </div>
        </Layout>
    );
}

export default function SubscriptionDetails() {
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
            <SubscriptionDetailsContent />
        </Suspense>
    );
}
