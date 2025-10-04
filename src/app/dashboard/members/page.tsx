"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DataTable from "react-data-table-component";
import axios from "axios";
import Layout from "../../../components/Layout";
import { buildApiUrl, getAuthHeadersWithoutContentType, API_CONFIG } from "../../../constants/api";

// Types
interface Member {
    _id: string;
    shg_group_id: string;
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
    is_completed_yn: boolean;
}

interface SHGGroup {
    _id: string;
    name: string;
    start_date: string;
    code: string;
    is_active_yn: boolean;
    users: Member[];
}

interface ApiResponse {
    success: boolean;
    message: string;
    data: SHGGroup[];
}

function GroupMembersContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const groupId = searchParams.get('groupId');
    const groupName = searchParams.get('groupName');
    const groupCode = searchParams.get('groupCode');

    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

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

    // Fetch group members
    const fetchGroupMembers = useCallback(async () => {
        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                return;
            }

            if (!groupId) {
                alert("Group ID not found");
                router.push('/dashboard');
                return;
            }

            // Fetch all groups to find the specific group
            const response = await axios.get<ApiResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.SHG_GROUPS_LIST, { limit: 100, offset: 0 }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data.success) {
                const targetGroup = response.data.data.find(group => group._id === groupId);
                if (targetGroup) {
                    setMembers(targetGroup.users);
                } else {
                    alert("Group not found");
                    router.push('/dashboard');
                }
            }
        } catch (error) {
            console.error("Error fetching group members:", error);
            alert("Error fetching group members. Please check your authentication.");
        } finally {
            setLoading(false);
        }
    }, [groupId, router]);

    useEffect(() => {
        fetchGroupMembers();
    }, [groupId, fetchGroupMembers]);

    // Handle member row click - navigate to member details
    const handleMemberClick = (member: Member) => {
        router.push(`/member/${member._id}?groupName=${encodeURIComponent(groupName || '')}&groupCode=${encodeURIComponent(groupCode || '')}`);
    };

    // Handle back to dashboard
    const handleBackToDashboard = () => {
        router.push('/dashboard');
    };

    // Filter members based on search term
    const filteredMembers = members.filter(member => 
        member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.mobile_no.includes(searchTerm) ||
        member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.role.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN');
    };

    // Format currency
    const formatCurrency = (amount: number) => {
        return `₹${amount.toLocaleString()}`;
    };

    // Get role badge color
    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case 'president':
                return 'bg-purple-100 text-purple-800';
            case 'vice_president':
                return 'bg-blue-100 text-blue-800';
            case 'secretary':
                return 'bg-green-100 text-green-800';
            case 'treasurer':
                return 'bg-yellow-100 text-yellow-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    // Table columns
    const columns = [
        {
            name: 'Name',
            selector: (row: Member) => row.name,
            sortable: true,
            width: '200px',
            cell: (row: Member) => (
                <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-medium text-sm mr-3">
                        {row.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div className="font-medium text-gray-900">{row.name}</div>
                        <div className="text-sm text-gray-500">{row.mobile_no}</div>
                    </div>
                </div>
            ),
        },
        {
            name: 'Role',
            selector: (row: Member) => row.role,
            sortable: true,
            width: '150px',
            cell: (row: Member) => (
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleBadgeColor(row.role)}`}>
                    {row.role.replace('_', ' ').toUpperCase()}
                </span>
            ),
        },
        {
            name: 'Email',
            selector: (row: Member) => row.email || 'N/A',
            sortable: true,
            width: '200px',
            cell: (row: Member) => (
                <span className="text-sm text-gray-600">
                    {row.email || 'N/A'}
                </span>
            ),
        },
        {
            name: 'Deposit Amount',
            selector: (row: Member) => row.deposit_amount,
            sortable: true,
            width: '180px',
            cell: (row: Member) => (
                <span className="font-medium text-green-600">
                    {formatCurrency(row.deposit_amount)}
                </span>
            ),
        },
        {
            name: 'Joining Date',
            selector: (row: Member) => formatDate(row.joining_date),
            sortable: true,
            width: '160px',
        },
        {
            name: 'Gender',
            selector: (row: Member) => row.gender || 'N/A',
            sortable: true,
            width: '100px',
        },
        {
            name: 'Status',
            selector: (row: Member) => row.is_completed_yn ? 'Complete' : 'Incomplete',
            sortable: true,
            width: '120px',
            cell: (row: Member) => (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    row.is_completed_yn 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                }`}>
                    {row.is_completed_yn ? 'Complete' : 'Incomplete'}
                </span>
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
                minHeight: '64px',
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
                {/* Header with Back Button */}
                <div className="mb-6">
                    <div className="flex items-center mb-4">
                        <button
                            onClick={handleBackToDashboard}
                            className="flex items-center text-blue-600 hover:text-blue-800 font-medium mr-4"
                        >
                            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                            Back to Dashboard
                        </button>
                    </div>
                    
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-4">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">
                            {groupName} Members
                        </h1>
                        <p className="text-gray-600">
                            Group Code: <span className="font-medium">{groupCode}</span> | 
                            Total Members: <span className="font-medium">{members.length}</span>
                        </p>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                    <div className="max-w-md">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <input
                                type="text"
                                placeholder="Search members by name, phone, email, or role..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                            />
                        </div>
                    </div>
                </div>

                {/* Table Container */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={filteredMembers}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 20, 30, 50]}
                        progressPending={loading}
                        onRowClicked={handleMemberClick}
                        customStyles={customStyles}
                        highlightOnHover
                        pointerOnHover
                        responsive
                        striped
                        noDataComponent={
                            <div className="text-center py-8">
                                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <p className="text-gray-500 mt-2">No members found in this group</p>
                            </div>
                        }
                        progressComponent={
                            <div className="text-center py-8">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <p className="mt-2 text-gray-500">Loading members...</p>
                            </div>
                        }
                    />
                </div>
            </div>
        </Layout>
    );
}

export default function GroupMembers() {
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
            <GroupMembersContent />
        </Suspense>
    );
}
