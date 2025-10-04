"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter } from "next/navigation";
import DataTable from "react-data-table-component";
import axios from "axios";
import Layout from "../../components/Layout";
import { buildApiUrl, getAuthHeadersWithoutContentType, API_CONFIG } from "../../constants/api";

// Types
interface GovernmentScheme {
    _id: string;
    scheme_name: string;
    details: string;
    benefits?: string;
    eligibility?: string;
    application_process?: string;
    documents_required?: string;
    clear_source_of_information: string;
    disclaimer: string;
    lang: 'hi' | 'en' | 'mr';
    createdAt: string;
    updatedAt: string;
}

interface ApiResponse {
    message: string;
    count: number;
    data: GovernmentScheme[];
}

interface CountByLangResponse {
    totalCt: number;
    data: Array<{
        _id: string;
        count: number;
    }>;
}

function GovernmentSchemesContent() {
    const router = useRouter();
    
    const [schemes, setSchemes] = useState<GovernmentScheme[]>([]);
    const [filteredSchemes, setFilteredSchemes] = useState<GovernmentScheme[]>([]);
    const [languageCounts, setLanguageCounts] = useState<{totalCt: number, en: number, hi: number, mr: number}>({
        totalCt: 0,
        en: 0,
        hi: 0,
        mr: 0
    });
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedLang, setSelectedLang] = useState<string>("all");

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

    // Fetch government schemes
    const fetchSchemes = useCallback(async (langFilter?: string) => {
        try {
            setLoading(true);
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push('/login');
                return;
            }

            // Build URL with language filter if provided
            const params = langFilter && langFilter !== 'all' ? { lang: langFilter } : undefined;
            
            const response = await axios.get<ApiResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.GOVT_SCHEMES_GET_ALL, params),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data && response.data.data) {
                setSchemes(response.data.data);
                setFilteredSchemes(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching government schemes:", error);
            alert("Error fetching government schemes. Please check your authentication.");
        } finally {
            setLoading(false);
        }
    }, [router]);

    // Fetch language counts for statistics
    const fetchLanguageCounts = useCallback(async () => {
        try {
            const token = getTokenFromCookies();
            
            if (!token) {
                return;
            }

            const response = await axios.get<CountByLangResponse>(
                buildApiUrl(API_CONFIG.ENDPOINTS.GOVT_SCHEMES_COUNT_BY_LANG),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data) {
                const counts = {
                    totalCt: response.data.totalCt,
                    en: 0,
                    hi: 0,
                    mr: 0
                };

                // Map the response data to our counts object
                response.data.data.forEach(item => {
                    if (item._id === 'en') counts.en = item.count;
                    if (item._id === 'hi') counts.hi = item.count;
                    if (item._id === 'mr') counts.mr = item.count;
                });

                setLanguageCounts(counts);
            }
        } catch (error) {
            console.error("Error fetching language counts:", error);
        }
    }, []);

    useEffect(() => {
        fetchSchemes(selectedLang);
        // Fetch language counts for statistics
        fetchLanguageCounts();
    }, [fetchSchemes, selectedLang, fetchLanguageCounts]);

    // Filter schemes based on search term only (language filtering is now server-side)
    useEffect(() => {
        let filtered = schemes;

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(scheme => 
                scheme.scheme_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                scheme.details.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        setFilteredSchemes(filtered);
    }, [schemes, searchTerm]);

    // Handle create new scheme
    const handleCreateScheme = () => {
        router.push('/government-schemes/create');
    };

    // Handle edit scheme
    const handleEditScheme = (scheme: GovernmentScheme) => {
        router.push(`/government-schemes/edit?id=${scheme._id}`);
    };

    // Handle delete scheme
    const handleDeleteScheme = useCallback(async (scheme: GovernmentScheme) => {
        const confirmDelete = window.confirm(
            `Are you sure you want to delete the scheme "${scheme.scheme_name}"? This action cannot be undone.`
        );
        
        if (!confirmDelete) {
            return;
        }

        try {
            const token = getTokenFromCookies();
            
            if (!token) {
                alert("Please login first");
                router.push('/login');
                return;
            }

            const response = await axios.delete(
                buildApiUrl(API_CONFIG.ENDPOINTS.GOVT_SCHEMES_DELETE, { id: scheme._id }),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data) {
                alert('Government scheme deleted successfully!');
                // Refresh the schemes list and counts
                fetchSchemes(selectedLang);
                fetchLanguageCounts();
            }
        } catch (error) {
            console.error("Error deleting government scheme:", error);
            alert("Error deleting government scheme. Please try again.");
        }
    }, [router, fetchSchemes, selectedLang, fetchLanguageCounts]);

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN');
    };

    // Get language label
    const getLanguageLabel = (lang: string) => {
        switch (lang) {
            case 'hi': return 'Hindi';
            case 'en': return 'English';
            case 'mr': return 'Marathi';
            default: return lang;
        }
    };

    // Get language badge color
    const getLanguageBadgeColor = (lang: string) => {
        switch (lang) {
            case 'hi': return 'bg-orange-100 text-orange-800';
            case 'en': return 'bg-blue-100 text-blue-800';
            case 'mr': return 'bg-green-100 text-green-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    // Table columns
    const columns = [
        {
            name: 'Scheme Name',
            selector: (row: GovernmentScheme) => row.scheme_name,
            sortable: true,
            width: '300px',
            cell: (row: GovernmentScheme) => (
                <div className="font-medium text-gray-900">
                    {row.scheme_name}
                </div>
            ),
        },
        {
            name: 'Language',
            selector: (row: GovernmentScheme) => row.lang,
            sortable: true,
            width: '120px',
            cell: (row: GovernmentScheme) => (
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getLanguageBadgeColor(row.lang)}`}>
                    {getLanguageLabel(row.lang)}
                </span>
            ),
        },
        {
            name: 'Source',
            selector: (row: GovernmentScheme) => row.clear_source_of_information,
            sortable: true,
            width: '200px',
            cell: (row: GovernmentScheme) => (
                <a 
                    href={row.clear_source_of_information}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm underline"
                >
                    View Source
                </a>
            ),
        },
        {
            name: 'Created Date',
            selector: (row: GovernmentScheme) => formatDate(row.createdAt),
            sortable: true,
            width: '160px',
        },
        {
            name: 'Actions',
            width: '180px',
            cell: (row: GovernmentScheme) => (
                <div className="flex space-x-2">
                    <button
                        onClick={() => handleEditScheme(row)}
                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200"
                        title="Edit scheme"
                    >
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                    </button>
                    <button
                        onClick={() => handleDeleteScheme(row)}
                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200"
                        title="Delete scheme"
                    >
                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                {/* Header */}
                <div className="mb-8">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 mb-2">Government Schemes</h1>
                            <p className="text-gray-600">Manage government schemes information</p>
                        </div>
                        <button
                            onClick={handleCreateScheme}
                            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 flex items-center"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Create New Scheme
                        </button>
                    </div>
                </div>

                {/* Filters */}
                <div className="mb-6 flex flex-col sm:flex-row gap-4">
                    {/* Search Bar */}
                    <div className="flex-1 max-w-md">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <input
                                type="text"
                                placeholder="Search schemes by name or details..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
                            />
                        </div>
                    </div>

                    {/* Language Filter */}
                    <div className="w-full sm:w-48">
                        <select
                            value={selectedLang}
                            onChange={(e) => setSelectedLang(e.target.value)}
                            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        >
                            <option value="all">All Languages</option>
                            <option value="en">English</option>
                            <option value="hi">Hindi</option>
                            <option value="mr">Marathi</option>
                        </select>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">Total Schemes</p>
                                <p className="text-2xl font-semibold text-gray-900">{languageCounts.totalCt}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center">
                            <div className="p-2 bg-green-100 rounded-lg">
                                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">English</p>
                                <p className="text-2xl font-semibold text-gray-900">
                                    {languageCounts.en}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center">
                            <div className="p-2 bg-orange-100 rounded-lg">
                                <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">Hindi</p>
                                <p className="text-2xl font-semibold text-gray-900">
                                    {languageCounts.hi}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center">
                            <div className="p-2 bg-purple-100 rounded-lg">
                                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2 2z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <p className="text-sm font-medium text-gray-500">Marathi</p>
                                <p className="text-2xl font-semibold text-gray-900">
                                    {languageCounts.mr}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table Container */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={filteredSchemes}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 20, 30, 50]}
                        progressPending={loading}
                        customStyles={customStyles}
                        highlightOnHover
                        pointerOnHover
                        responsive
                        striped
                        noDataComponent={
                            <div className="text-center py-8">
                                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p className="text-gray-500 mt-2">No government schemes found</p>
                                <button
                                    onClick={handleCreateScheme}
                                    className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium"
                                >
                                    Create Your First Scheme
                                </button>
                            </div>
                        }
                        progressComponent={
                            <div className="text-center py-8">
                                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <p className="mt-2 text-gray-500">Loading schemes...</p>
                            </div>
                        }
                    />
                </div>
            </div>
        </Layout>
    );
}

export default function GovernmentSchemes() {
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
            <GovernmentSchemesContent />
        </Suspense>
    );
}
