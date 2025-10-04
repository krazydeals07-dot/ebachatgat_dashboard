"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import DataTable from "react-data-table-component";
import axios from "axios";
import Layout from "../../components/Layout";
import { buildApiUrl, getAuthHeadersWithoutContentType, getAuthHeaders, API_CONFIG } from "../../constants/api";

// Types
interface User {
    _id: string;
    name: string;
    role: string;
    deposit_amount: number;
    joining_date: string;
    mobile_no: string;
    email: string;
    gender?: string;
    pan_card?: string;
    aadhar_no?: string;
    address?: string;
    nominee?: string;
    nominee_relation?: string;
}

interface SHGGroup {
    _id: string;
    name: string;
    start_date: string;
    code: string;
    is_active_yn: boolean;
    users: User[];
    secret: string;
}

interface ApiResponse {
    success: boolean;
    message: string;
    data: SHGGroup[];
}

export default function Dashboard() {
    const router = useRouter();
    const [shgGroups, setSHGGroups] = useState<SHGGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalRows, setTotalRows] = useState(0);
    const [perPage, setPerPage] = useState(10);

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

    // Fetch SHG groups
    const fetchSHGGroups = useCallback(async (page: number = 1, limit: number = 10) => {
        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                return;
            }

            const offset = (page - 1) * limit;
            const response = await axios.get<ApiResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.SHG_GROUPS_LIST, { limit, offset }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data.success) {
                setSHGGroups(response.data.data);
                // For now, we'll estimate total rows since API doesn't provide it
                setTotalRows(response.data.data.length < limit ? (page - 1) * limit + response.data.data.length : page * limit + 1);
            }
        } catch (error) {
            console.error("Error fetching SHG groups:", error);
            alert("Error fetching SHG groups. Please check your authentication.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSHGGroups(currentPage, perPage);
    }, [currentPage, perPage, fetchSHGGroups]);

    // Handle row click - navigate to members page
    const handleRowClick = (row: SHGGroup) => {
        router.push(`/dashboard/members?groupId=${row._id}&groupName=${encodeURIComponent(row.name)}&groupCode=${encodeURIComponent(row.code)}`);
    };

    // Handle subscription details button click
    const handleSubscriptionClick = (e: React.MouseEvent, row: SHGGroup) => {
        e.stopPropagation(); // Prevent row click
        router.push(`/dashboard/subscription-details?groupId=${row._id}&groupName=${encodeURIComponent(row.name)}&groupCode=${encodeURIComponent(row.code)}`);
    };

    // Handle activate/deactivate group
    const handleToggleGroupStatus = async (e: React.MouseEvent, row: SHGGroup) => {
        e.stopPropagation(); // Prevent row click
        
        const action = row.is_active_yn ? 'deactivate' : 'activate';
        const confirmMessage = `Are you sure you want to ${action} the group "${row.name}"?`;
        
        if (!confirm(confirmMessage)) {
            return;
        }

        try {
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                return;
            }

            const response = await axios.patch(
                buildApiUrl(API_CONFIG.ENDPOINTS.SHG_GROUPS_DEACTIVATE),
                {
                    shg_group_id: row._id,
                    is_active_yn: !row.is_active_yn
                },
                {
                    headers: getAuthHeaders(token)
                }
            );

            if (response.data.success) {
                alert(`Group ${action}d successfully`);
                // Refresh the data
                fetchSHGGroups(currentPage, perPage);
            } else {
                alert(`Failed to ${action} group: ${response.data.message}`);
            }
        } catch (error) {
            console.error(`Error ${action}ing group:`, error);
            alert(`Error ${action}ing group. Please try again.`);
        }
    };

    // Handle page change
    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    // Handle per page change
    const handlePerRowsChange = (newPerPage: number, page: number) => {
        setPerPage(newPerPage);
        setCurrentPage(page);
    };

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN');
    };

    // Table columns
    const columns = [
        {
            name: 'ID',
            selector: (row: SHGGroup) => row._id,
            sortable: true,
            width: '120px',
        },
        {
            name: 'Name',
            selector: (row: SHGGroup) => row.name,
            sortable: true,
            width: '200px',
        },
        {
            name: 'Start Date',
            selector: (row: SHGGroup) => formatDate(row.start_date),
            sortable: true,
            width: '130px',
        },
        {
            name: 'Code',
            selector: (row: SHGGroup) => row.code,
            sortable: true,
            width: '150px',
        },
        {
            name: 'Secret',
            selector: (row: SHGGroup) => row.secret,
            sortable: true,
            width: '150px',
        },
        {
            name: 'Member Count',
            selector: (row: SHGGroup) => row.users.length,
            sortable: true,
            width: '160px',
        },
        {
            name: 'Status',
            selector: (row: SHGGroup) => row.is_active_yn ? 'Active' : 'Inactive',
            sortable: true,
            width: '100px',
            cell: (row: SHGGroup) => (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    row.is_active_yn 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                }`}>
                    {row.is_active_yn ? 'Active' : 'Inactive'}
                </span>
            ),
        },
        {
            name: 'Actions',
            selector: () => '',
            sortable: false,
            width: '250px',
            cell: (row: SHGGroup) => (
                <div className="flex gap-2">
                    <button
                        onClick={(e) => handleSubscriptionClick(e, row)}
                        className="px-3 py-1 bg-blue-500 text-white text-xs rounded-md hover:bg-blue-600 transition-colors duration-200 flex items-center gap-1"
                    >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Subscription
                    </button>
                    <button
                        onClick={(e) => handleToggleGroupStatus(e, row)}
                        className={`px-3 py-1 text-white text-xs rounded-md transition-colors duration-200 flex items-center gap-1 ${
                            row.is_active_yn 
                                ? 'bg-red-500 hover:bg-red-600' 
                                : 'bg-green-500 hover:bg-green-600'
                        }`}
                    >
                        {row.is_active_yn ? (
                            <>
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636M5.636 18.364l12.728-12.728" />
                                </svg>
                                Deactivate
                            </>
                        ) : (
                            <>
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Activate
                            </>
                        )}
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
                '&:hover': {
                    backgroundColor: '#f1f5f9',
                    cursor: 'pointer',
                },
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
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">SHG Groups Overview</h1>
                    <p className="text-gray-600">Manage and view all Self Help Groups</p>
                </div>

                {/* Table Container */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={shgGroups}
                        pagination
                        paginationServer
                        paginationTotalRows={totalRows}
                        paginationDefaultPage={currentPage}
                        paginationPerPage={perPage}
                        paginationRowsPerPageOptions={[10, 20, 30, 50]}
                        onChangeRowsPerPage={handlePerRowsChange}
                        onChangePage={handlePageChange}
                        progressPending={loading}
                        onRowClicked={handleRowClick}
                        customStyles={customStyles}
                        highlightOnHover
                        pointerOnHover
                        responsive
                        striped
                        noDataComponent={
                            <div className="text-center py-8">
                                <p className="text-gray-500">No SHG groups found</p>
                            </div>
                        }
                        progressComponent={
                            <div className="text-center py-8">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <p className="mt-2 text-gray-500">Loading SHG groups...</p>
                            </div>
                        }
                    />
                </div>
            </div>
        </Layout>
    );
}
