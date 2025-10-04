"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { buildApiUrl, getAuthHeadersWithoutContentType, API_CONFIG } from "../constants/api";

interface LayoutProps {
    children: React.ReactNode;
}

interface AdminData {
    _id: string;
    name: string;
    email: string;
    mobile_no: string;
    createdAt: string;
    updatedAt: string;
    last_login_date: string;
}

interface AdminApiResponse {
    message: string;
    data: AdminData;
}

export default function Layout({ children }: LayoutProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [showAdminModal, setShowAdminModal] = useState(false);
    const [adminData, setAdminData] = useState<AdminData | null>(null);
    const [loadingAdmin, setLoadingAdmin] = useState(false);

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

    // Get admin_id from cookies
    const getAdminIdFromCookies = () => {
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'admin_id') {
                return value;
            }
        }
        return null;
    };

    // Check authentication
    useEffect(() => {
        const token = getTokenFromCookies();
        if (!token) {
            router.push("/login");
        }
    }, [router]);

    // Handle logout
    const handleLogout = () => {
        document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        document.cookie = "admin_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        router.push("/login");
    };

    // Fetch admin details
    const fetchAdminDetails = async () => {
        try {
            setLoadingAdmin(true);
            const token = getTokenFromCookies();
            const adminId = getAdminIdFromCookies();
            
            if (!token || !adminId) {
                console.error("Missing token or admin_id");
                return;
            }
            
            const response = await axios.get<AdminApiResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN_BY_ID, { id: adminId }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            setAdminData(response.data.data);
        } catch (error) {
            console.error("Error fetching admin details:", error);
        } finally {
            setLoadingAdmin(false);
        }
    };

    // Handle admin profile click
    const handleAdminProfileClick = () => {
        if (!adminData) {
            fetchAdminDetails();
        }
        setShowAdminModal(true);
    };

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Navigation items
    const navigationItems = [
        {
            name: 'Dashboard',
            href: '/dashboard',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v4H8V5z" />
                </svg>
            )
        },
        {
            name: 'Issues',
            href: '/issues',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
            )
        },
        {
            name: 'Government Schemes',
            href: '/government-schemes',
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            )
        }
    ];

    return (
        <div className="min-h-screen bg-gray-50 flex">
            {/* Sidebar */}
            <div className={`${isSidebarOpen ? 'w-64' : 'w-16'} transition-all duration-300 bg-gradient-to-b from-blue-600 to-purple-700 text-white flex flex-col`}>
                {/* Logo/Header */}
                <div className="p-4 border-b border-blue-500/20">
                    <div className="flex items-center">
                        <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-blue-600 font-bold text-sm">
                            E
                        </div>
                        {isSidebarOpen && (
                            <div className="ml-3">
                                <h2 className="text-lg font-bold">EbaChatGat</h2>
                                <p className="text-xs text-blue-100">Dashboard</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4">
                    <ul className="space-y-2">
                        {navigationItems.map((item) => {
                            const isActive = pathname === item.href;
                            return (
                                <li key={item.name}>
                                    <Link
                                        href={item.href}
                                        className={`flex items-center px-3 py-2 rounded-lg transition-colors duration-200 ${
                                            isActive 
                                                ? 'bg-white/20 text-white' 
                                                : 'text-blue-100 hover:bg-white/10 hover:text-white'
                                        }`}
                                    >
                                        <span className="flex-shrink-0">{item.icon}</span>
                                        {isSidebarOpen && (
                                            <span className="ml-3 font-medium">{item.name}</span>
                                        )}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                {/* Toggle Button */}
                <div className="p-4 border-t border-blue-500/20">
                    <button
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        className="w-full flex items-center justify-center px-3 py-2 text-blue-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors duration-200"
                    >
                        <svg 
                            className={`w-5 h-5 transition-transform duration-200 ${isSidebarOpen ? 'rotate-180' : ''}`} 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        {isSidebarOpen && <span className="ml-2">Collapse</span>}
                    </button>
                </div>

                {/* User Profile & Logout */}
                <div className="p-4 border-t border-blue-500/20">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center px-3 py-2 text-blue-100 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors duration-200"
                    >
                        <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        {isSidebarOpen && <span className="ml-3">Logout</span>}
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col">
                {/* Top Header */}
                <header className="bg-white shadow-sm border-b border-gray-200">
                    <div className="px-6 py-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <button
                                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                                    className="lg:hidden p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                </button>
                                <h1 className="text-xl font-semibold text-gray-900 ml-2">
                                    {pathname === '/dashboard' ? 'SHG Groups' : 
                                     pathname.startsWith('/member/') ? 'Member Details' :
                                     pathname.startsWith('/issues') ? 'Issues Management' :
                                     pathname.startsWith('/government-schemes') ? 'Government Schemes' : 'Dashboard'}
                                </h1>
                            </div>
                            
                            {/* Quick Actions */}
                            <div className="flex items-center space-x-3">
                                <div className="text-sm text-gray-500">
                                    Welcome back!
                                </div>
                                <button
                                    onClick={handleAdminProfileClick}
                                    className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-medium text-sm hover:from-blue-600 hover:to-purple-600 transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                                >
                                    {adminData ? adminData.name.charAt(0).toUpperCase() : 'A'}
                                </button>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-auto">
                    {children}
                </main>
            </div>

            {/* Admin Profile Modal */}
            {showAdminModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg max-w-md w-full overflow-hidden shadow-xl">
                        {/* Modal Header */}
                        <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-purple-50 border-b border-gray-200">
                            <div className="flex justify-between items-center">
                                <div className="flex items-center">
                                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg mr-4">
                                        {adminData ? adminData.name.charAt(0).toUpperCase() : 'A'}
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900">Admin Profile</h2>
                                        <p className="text-sm text-gray-600">Account Information</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowAdminModal(false)}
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
                            {loadingAdmin ? (
                                <div className="text-center py-8">
                                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                    <p className="mt-2 text-gray-500">Loading admin details...</p>
                                </div>
                            ) : adminData ? (
                                <div className="space-y-4">
                                    {/* Personal Information */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                                            <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                            Personal Details
                                        </h3>
                                        <div className="space-y-3">
                                            <div className="flex justify-between py-2 border-b border-gray-100">
                                                <span className="text-sm font-medium text-gray-500">Full Name</span>
                                                <span className="text-sm text-gray-900 font-medium">{adminData.name}</span>
                                            </div>
                                            <div className="flex justify-between py-2 border-b border-gray-100">
                                                <span className="text-sm font-medium text-gray-500">Email</span>
                                                <span className="text-sm text-gray-900">{adminData.email}</span>
                                            </div>
                                            <div className="flex justify-between py-2 border-b border-gray-100">
                                                <span className="text-sm font-medium text-gray-500">Mobile Number</span>
                                                <span className="text-sm text-gray-900">{adminData.mobile_no}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Account Activity */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                                            <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            Account Activity
                                        </h3>
                                        <div className="space-y-3">
                                            <div className="flex justify-between py-2 border-b border-gray-100">
                                                <span className="text-sm font-medium text-gray-500">Account Created</span>
                                                <span className="text-sm text-gray-900">{formatDate(adminData.createdAt)}</span>
                                            </div>
                                            <div className="flex justify-between py-2 border-b border-gray-100">
                                                <span className="text-sm font-medium text-gray-500">Last Updated</span>
                                                <span className="text-sm text-gray-900">{formatDate(adminData.updatedAt)}</span>
                                            </div>
                                            <div className="flex justify-between py-2">
                                                <span className="text-sm font-medium text-gray-500">Last Login</span>
                                                <span className="text-sm text-gray-900">{formatDate(adminData.last_login_date)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                    </svg>
                                    <p className="mt-2 text-gray-500">Failed to load admin details</p>
                                    <button
                                        onClick={fetchAdminDetails}
                                        className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                    >
                                        Retry
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                            <div className="flex justify-end">
                                <button
                                    onClick={() => setShowAdminModal(false)}
                                    className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
