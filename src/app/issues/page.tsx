"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter } from "next/navigation";
import DataTable from "react-data-table-component";
import axios from "axios";
import Layout from "../../components/Layout";
import { buildApiUrl, getAuthHeadersWithoutContentType, API_CONFIG } from "../../constants/api";

// Types
interface SHGGroup {
    _id: string;
    name: string;
    code: string;
}

interface Member {
    _id: string;
    name: string;
    role: string;
    mobile_no: string;
}

interface Issue {
    _id: string;
    shg_group_id: SHGGroup;
    member_id: Member;
    desc: string;
    severity: string;
    status: string;
    resolved_date: string | null;
    image: string;
    createdAt: string;
    updatedAt: string;
    ageInDays: number;
    id: string;
    resolution_notes?: string;
}

interface Pagination {
    current_page: number;
    total_pages: number;
    total_count: number;
    per_page: number;
    has_next: boolean;
    has_prev: boolean;
}

interface IssuesApiResponse {
    success: boolean;
    message: string;
    data: Issue[];
    pagination: Pagination;
}

function IssuesContent() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'active' | 'closed'>('active');
    const [issues, setIssues] = useState<Issue[]>([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [showCloseModal, setShowCloseModal] = useState(false);
    const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
    const [resolutionNotes, setResolutionNotes] = useState("");
    const [closingIssue, setClosingIssue] = useState(false);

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

    // Fetch issues
    const fetchIssues = useCallback(async (status: 'active' | 'closed') => {
        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push("/login");
                return;
            }

            const response = await axios.get<IssuesApiResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.ISSUES_LIST, { status }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data.success) {
                setIssues(response.data.data);
                setPagination(response.data.pagination);
            }
        } catch (error: unknown) {
            console.error("Error fetching issues:", error);
            if (error && typeof error === 'object' && 'response' in error) {
                const axiosError = error as { response?: { data?: { message?: string } } };
                if (axiosError.response?.data?.message) {
                    alert(`Error: ${axiosError.response.data.message}`);
                } else {
                    alert("Error fetching issues. Please check your authentication.");
                }
            } else {
                alert("Error fetching issues. Please check your authentication.");
            }
        } finally {
            setLoading(false);
        }
    }, [router]);

    useEffect(() => {
        fetchIssues(activeTab);
    }, [activeTab, fetchIssues]);

    // Handle tab change
    const handleTabChange = (tab: 'active' | 'closed') => {
        setActiveTab(tab);
    };

    // Handle close issue button click
    const handleCloseIssueClick = (issue: Issue) => {
        setSelectedIssue(issue);
        setResolutionNotes("");
        setShowCloseModal(true);
    };

    // Handle close issue submission
    const handleCloseIssue = async () => {
        if (!selectedIssue || !resolutionNotes.trim()) {
            alert("Please enter resolution notes");
            return;
        }

        try {
            setClosingIssue(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push("/login");
                return;
            }

            // Create FormData for multipart/form-data request
            const formData = new FormData();
            formData.append('status', 'closed');
            formData.append('resolution_notes', resolutionNotes.trim());

            const response = await axios.put(
                buildApiUrl(API_CONFIG.ENDPOINTS.ISSUES_UPDATE, { id: selectedIssue._id }),
                formData,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            if (response.data.success) {
                alert("Issue closed successfully!");
                setShowCloseModal(false);
                setSelectedIssue(null);
                setResolutionNotes("");
                // Refresh the active issues list
                fetchIssues('active');
            }
        } catch (error: unknown) {
            console.error("Error closing issue:", error);
            if (error && typeof error === 'object' && 'response' in error) {
                const axiosError = error as { response?: { data?: { message?: string } } };
                if (axiosError.response?.data?.message) {
                    alert(`Error: ${axiosError.response.data.message}`);
                } else {
                    alert("Error closing issue. Please try again.");
                }
            } else {
                alert("Error closing issue. Please try again.");
            }
        } finally {
            setClosingIssue(false);
        }
    };

    // Handle close modal
    const handleCloseModal = () => {
        setShowCloseModal(false);
        setSelectedIssue(null);
        setResolutionNotes("");
    };

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN');
    };

    // Get severity badge color
    const getSeverityBadgeColor = (severity: string) => {
        switch (severity.toLowerCase()) {
            case 'critical':
                return 'bg-red-100 text-red-800';
            case 'major':
                return 'bg-orange-100 text-orange-800';
            case 'minor':
                return 'bg-yellow-100 text-yellow-800';
            case 'low':
                return 'bg-blue-100 text-blue-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    // Get status badge color
    const getStatusBadgeColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'active':
                return 'bg-green-100 text-green-800';
            case 'closed':
                return 'bg-gray-100 text-gray-800';
            default:
                return 'bg-blue-100 text-blue-800';
        }
    };

    // Table columns
    const columns = [
        {
            name: 'Issue ID',
            selector: (row: Issue) => row._id,
            sortable: true,
            width: '180px',
            cell: (row: Issue) => (
                <span className="font-mono text-xs">{row._id}</span>
            ),
        },
        {
            name: 'Group',
            selector: (row: Issue) => row.shg_group_id.name,
            sortable: true,
            width: '150px',
            cell: (row: Issue) => (
                <div>
                    <div className="font-medium text-sm">{row.shg_group_id.name}</div>
                    <div className="text-xs text-gray-500">{row.shg_group_id.code}</div>
                </div>
            ),
        },
        {
            name: 'Member',
            selector: (row: Issue) => row.member_id.name,
            sortable: true,
            width: '150px',
            cell: (row: Issue) => (
                <div>
                    <div className="font-medium text-sm">{row.member_id.name}</div>
                    <div className="text-xs text-gray-500">{row.member_id.role}</div>
                    <div className="text-xs text-gray-500">{row.member_id.mobile_no}</div>
                </div>
            ),
        },
        {
            name: 'Description',
            selector: (row: Issue) => row.desc,
            sortable: true,
            width: '200px',
            cell: (row: Issue) => (
                <div className="max-h-16 overflow-y-auto text-sm">
                    {row.desc}
                </div>
            ),
        },
        {
            name: 'Severity',
            selector: (row: Issue) => row.severity,
            sortable: true,
            width: '100px',
            cell: (row: Issue) => (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityBadgeColor(row.severity)}`}>
                    {row.severity.toUpperCase()}
                </span>
            ),
        },
        {
            name: 'Status',
            selector: (row: Issue) => row.status,
            sortable: true,
            width: '100px',
            cell: (row: Issue) => (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(row.status)}`}>
                    {row.status.toUpperCase()}
                </span>
            ),
        },
        // Conditional column based on tab
        ...(activeTab === 'active' ? [{
            name: 'Age',
            selector: (row: Issue) => row.ageInDays,
            sortable: true,
            width: '100px',
            cell: (row: Issue) => (
                <span className="font-medium">{row.ageInDays}</span>
            ),
        }] : [{
            name: 'Resolution Notes',
            selector: (row: Issue) => row.resolution_notes || '',
            sortable: true,
            width: '200px',
            cell: (row: Issue) => (
                <div className="max-h-16 overflow-y-auto text-sm">
                    {row.resolution_notes || 'No resolution notes'}
                </div>
            ),
        }]),
        {
            name: 'Created Date',
            selector: (row: Issue) => formatDate(row.createdAt),
            sortable: true,
            width: '120px',
        },
        {
            name: 'Image',
            selector: () => '',
            sortable: false,
            width: '80px',
            cell: (row: Issue) => (
                row.image ? (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            window.open(row.image, '_blank');
                        }}
                        className="px-2 py-1 bg-blue-500 text-white text-xs rounded-md hover:bg-blue-600 transition-colors duration-200"
                    >
                        View
                    </button>
                ) : (
                    <span className="text-xs text-gray-400">No Image</span>
                )
            ),
        },
        // Only show Actions column for active issues
        ...(activeTab === 'active' ? [{
            name: 'Actions',
            selector: () => '',
            sortable: false,
            width: '100px',
            cell: (row: Issue) => (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        handleCloseIssueClick(row);
                    }}
                    className="px-3 py-1 bg-red-500 text-white text-xs rounded-md hover:bg-red-600 transition-colors duration-200 flex items-center gap-1"
                >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Close
                </button>
            ),
        }] : []),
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
                minHeight: '60px',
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
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Issues Management</h1>
                    <p className="text-gray-600">View and manage issues reported by SHG members</p>
                </div>

                {/* Tabs */}
                <div className="mb-6">
                    <div className="border-b border-gray-200">
                        <nav className="-mb-px flex space-x-8">
                            <button
                                onClick={() => handleTabChange('active')}
                                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                                    activeTab === 'active'
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                            >
                                Active Issues
                                {pagination && activeTab === 'active' && (
                                    <span className="ml-2 bg-blue-100 text-blue-600 py-0.5 px-2 rounded-full text-xs">
                                        {pagination.total_count}
                                    </span>
                                )}
                            </button>
                            <button
                                onClick={() => handleTabChange('closed')}
                                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                                    activeTab === 'closed'
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                            >
                                Closed Issues
                                {pagination && activeTab === 'closed' && (
                                    <span className="ml-2 bg-gray-100 text-gray-600 py-0.5 px-2 rounded-full text-xs">
                                        {pagination.total_count}
                                    </span>
                                )}
                            </button>
                        </nav>
                    </div>
                </div>

                {/* Issues Table */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={issues}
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
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                                <p className="text-gray-500 mt-2">
                                    No {activeTab} issues found
                                </p>
                            </div>
                        }
                        progressComponent={
                            <div className="text-center py-8">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <p className="mt-2 text-gray-500">Loading {activeTab} issues...</p>
                            </div>
                        }
                    />
                </div>

                {/* Pagination Info */}
                {pagination && (
                    <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
                        <div>
                            Showing {issues.length} of {pagination.total_count} {activeTab} issues
                        </div>
                        <div>
                            Page {pagination.current_page} of {pagination.total_pages}
                        </div>
                    </div>
                )}

                {/* Close Issue Modal */}
                {showCloseModal && selectedIssue && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg max-w-md w-full overflow-hidden shadow-xl">
                            {/* Modal Header */}
                            <div className="px-6 py-4 bg-red-50 border-b border-gray-200">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center">
                                        <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white mr-3">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h2 className="text-lg font-bold text-gray-900">Close Issue</h2>
                                            <p className="text-sm text-gray-600">Issue ID: {selectedIssue._id}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleCloseModal}
                                        className="text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
                                    >
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {/* Modal Body */}
                            <div className="p-6">
                                <div className="space-y-4">
                                    {/* Issue Details */}
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <h3 className="font-semibold text-gray-900 mb-2">Issue Details</h3>
                                        <div className="space-y-2 text-sm">
                                            <div><span className="font-medium">Group:</span> {selectedIssue.shg_group_id.name}</div>
                                            <div><span className="font-medium">Member:</span> {selectedIssue.member_id.name}</div>
                                            <div><span className="font-medium">Severity:</span> 
                                                <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${getSeverityBadgeColor(selectedIssue.severity)}`}>
                                                    {selectedIssue.severity.toUpperCase()}
                                                </span>
                                            </div>
                                            <div><span className="font-medium">Description:</span></div>
                                            <div className="bg-white p-2 rounded border max-h-20 overflow-y-auto text-xs">
                                                {selectedIssue.desc}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Resolution Notes */}
                                    <div>
                                        <label htmlFor="resolutionNotes" className="block text-sm font-medium text-gray-700 mb-2">
                                            Resolution Notes *
                                        </label>
                                        <textarea
                                            id="resolutionNotes"
                                            value={resolutionNotes}
                                            onChange={(e) => setResolutionNotes(e.target.value)}
                                            rows={4}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 text-gray-900 placeholder-gray-500"
                                            placeholder="Enter resolution notes describing how this issue was resolved..."
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
                                <button
                                    onClick={handleCloseModal}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors duration-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCloseIssue}
                                    disabled={closingIssue || !resolutionNotes.trim()}
                                    className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {closingIssue && (
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    )}
                                    {closingIssue ? 'Closing...' : 'Close Issue'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}

export default function Issues() {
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
            <IssuesContent />
        </Suspense>
    );
}
