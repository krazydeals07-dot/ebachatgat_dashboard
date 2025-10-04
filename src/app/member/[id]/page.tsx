"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams, useParams } from "next/navigation";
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
    createdAt: string;
    updatedAt: string;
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

function MemberDetailContent() {
    const router = useRouter();
    const params = useParams();
    const searchParams = useSearchParams();
    const memberId = params.id as string;
    const groupName = searchParams.get('groupName');
    const groupCode = searchParams.get('groupCode');

    const [member, setMember] = useState<Member | null>(null);
    const [loading, setLoading] = useState(true);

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

    // Fetch member details
    const fetchMemberDetails = useCallback(async () => {
        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                return;
            }

            if (!memberId) {
                alert("Member ID not found");
                router.push('/dashboard');
                return;
            }

            // Fetch all groups to find the specific member
            const response = await axios.get<ApiResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.SHG_GROUPS_LIST, { limit: 100, offset: 0 }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data.success) {
                let foundMember: Member | null = null;
                
                // Search through all groups to find the member
                for (const group of response.data.data) {
                    const targetMember = group.users.find(user => user._id === memberId);
                    if (targetMember) {
                        foundMember = targetMember;
                        break;
                    }
                }

                if (foundMember) {
                    setMember(foundMember);
                } else {
                    alert("Member not found");
                    router.push('/dashboard');
                }
            }
        } catch (error) {
            console.error("Error fetching member details:", error);
            alert("Error fetching member details. Please check your authentication.");
        } finally {
            setLoading(false);
        }
    }, [memberId, router]);

    useEffect(() => {
        fetchMemberDetails();
    }, [memberId, fetchMemberDetails]);

    // Handle back navigation
    const handleBack = () => {
        if (member) {
            router.push(`/dashboard/members?groupId=${member.shg_group_id}&groupName=${encodeURIComponent(groupName || '')}&groupCode=${encodeURIComponent(groupCode || '')}`);
        } else {
            router.push('/dashboard');
        }
    };

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    // Format currency
    const formatCurrency = (amount: number) => {
        return `₹${amount.toLocaleString()}`;
    };

    // Get role badge color
    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case 'president':
                return 'bg-purple-100 text-purple-800 border-purple-200';
            case 'vice_president':
                return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'secretary':
                return 'bg-green-100 text-green-800 border-green-200';
            case 'treasurer':
                return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            default:
                return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    if (loading) {
        return (
            <Layout>
                <div className="p-6 flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        <p className="mt-4 text-gray-500">Loading member details...</p>
                    </div>
                </div>
            </Layout>
        );
    }

    if (!member) {
        return (
            <Layout>
                <div className="p-6 flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                        <p className="mt-4 text-gray-500">Member not found</p>
                        <button
                            onClick={handleBack}
                            className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
                        >
                            Go Back
                        </button>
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
                        Back to Members
                    </button>

                    {/* Member Header Card */}
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-6 border border-blue-100">
                        <div className="flex items-center">
                            <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-2xl mr-6">
                                {member.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1">
                                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                                    {member.name}
                                </h1>
                                <div className="flex items-center space-x-4">
                                    <span className={`px-4 py-2 rounded-full text-sm font-medium border ${getRoleBadgeColor(member.role)}`}>
                                        {member.role.replace('_', ' ').toUpperCase()}
                                    </span>
                                    <span className="text-gray-600">
                                        <strong>Group:</strong> {groupName} ({groupCode})
                                    </span>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-sm text-gray-500 mb-1">Deposit Amount</div>
                                <div className="text-2xl font-bold text-green-600">
                                    {formatCurrency(member.deposit_amount)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Member Details Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Personal Information */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center mb-4">
                            <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <h2 className="text-xl font-semibold text-gray-900">Personal Information</h2>
                        </div>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Full Name</label>
                                    <p className="text-gray-900 font-medium">{member.name}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Gender</label>
                                    <p className="text-gray-900">{member.gender || 'Not specified'}</p>
                                </div>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Role in Group</label>
                                <p>
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleBadgeColor(member.role)}`}>
                                        {member.role.replace('_', ' ').toUpperCase()}
                                    </span>
                                </p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Joining Date</label>
                                <p className="text-gray-900 font-medium">{formatDate(member.joining_date)}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Profile Status</label>
                                <p>
                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                        member.is_completed_yn 
                                            ? 'bg-green-100 text-green-800' 
                                            : 'bg-yellow-100 text-yellow-800'
                                    }`}>
                                        {member.is_completed_yn ? 'Profile Complete' : 'Profile Incomplete'}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Contact Information */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center mb-4">
                            <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            <h2 className="text-xl font-semibold text-gray-900">Contact Information</h2>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-gray-500">Mobile Number</label>
                                <p className="text-gray-900 font-medium">{member.mobile_no}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Email Address</label>
                                <p className="text-gray-900">{member.email || 'Not provided'}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Address</label>
                                <p className="text-gray-900">{member.address || 'Not provided'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Financial Information */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center mb-4">
                            <svg className="w-5 h-5 text-yellow-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                            </svg>
                            <h2 className="text-xl font-semibold text-gray-900">Financial Information</h2>
                        </div>
                        <div className="space-y-4">
                            <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                                <label className="text-sm font-medium text-green-700">Total Deposit Amount</label>
                                <p className="text-3xl font-bold text-green-600">{formatCurrency(member.deposit_amount)}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">PAN Card Number</label>
                                <p className="text-gray-900 font-mono">{member.pan_card || 'Not provided'}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Aadhar Number</label>
                                <p className="text-gray-900 font-mono">{member.aadhar_no || 'Not provided'}</p>
                            </div>
                        </div>
                    </div>

                    {/* Nominee Information */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center mb-4">
                            <svg className="w-5 h-5 text-purple-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <h2 className="text-xl font-semibold text-gray-900">Nominee Information</h2>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-gray-500">Nominee Name</label>
                                <p className="text-gray-900 font-medium">{member.nominee || 'Not specified'}</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-500">Relationship</label>
                                <p className="text-gray-900">{member.nominee_relation || 'Not specified'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Account Activity */}
                <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center mb-4">
                        <svg className="w-5 h-5 text-gray-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <h2 className="text-xl font-semibold text-gray-900">Account Activity</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-sm font-medium text-gray-500">Account Created</label>
                            <p className="text-gray-900">{formatDate(member.createdAt)}</p>
                        </div>
                        <div>
                            <label className="text-sm font-medium text-gray-500">Last Updated</label>
                            <p className="text-gray-900">{formatDate(member.updatedAt)}</p>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}

export default function MemberDetail() {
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
            <MemberDetailContent />
        </Suspense>
    );
}
