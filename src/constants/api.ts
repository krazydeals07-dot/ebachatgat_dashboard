// API Configuration Constants
export const API_CONFIG = {
    // Base API URL
    BASE_URL: 'https://e-bachatgat-backend-app-five.vercel.app/api',
    
    // Blob Storage Base URL
    BLOB_BASE_URL: 'https://winlx8gcf2ijfapq.public.blob.vercel-storage.com',
    
    // API Endpoints
    ENDPOINTS: {
        // Authentication
        AUTH_VERIFY_TOKEN: '/auth/verify-token',
        ADMIN_LOGIN: '/admin/login',
        
        // Admin
        ADMIN_BY_ID: '/admin/get_admin_by_id',
        
        // SHG Groups
        SHG_GROUPS_LIST: '/shg-group/list',
        SHG_GROUPS_DEACTIVATE: '/shg-group/deactivate',
        
        // Subscriptions
        SUBSCRIPTION_GET_BY_GROUP: '/subscription/get-by-group',
        SUBSCRIPTION_CREATE: '/subscription/create',
        SUBSCRIPTION_UPDATE: '/subscription/update',
        SUBSCRIPTION_DELETE: '/subscription/delete',
        
        // Issues
        ISSUES_LIST: '/issues/list',
        ISSUES_UPDATE: '/issues/update',
        
        // Government Schemes
        GOVT_SCHEMES_GET_ALL: '/govt-schemes/get_all_schemes',
        GOVT_SCHEMES_COUNT_BY_LANG: '/govt-schemes/get_count_by_lang',
        GOVT_SCHEMES_CREATE: '/govt-schemes/create_scheme',
        GOVT_SCHEMES_UPDATE: '/govt-schemes/update_scheme',
        GOVT_SCHEMES_DELETE: '/govt-schemes/delete_scheme',
    }
} as const;

// Helper function to build full API URL
export const buildApiUrl = (endpoint: string, params?: Record<string, string | number>): string => {
    let url = `${API_CONFIG.BASE_URL}${endpoint}`;
    
    if (params) {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            searchParams.append(key, String(value));
        });
        url += `?${searchParams.toString()}`;
    }
    
    return url;
};

// Helper function to build full blob URL
export const buildBlobUrl = (path: string): string => {
    return `${API_CONFIG.BLOB_BASE_URL}${path}`;
};

// Common headers
export const getAuthHeaders = (token: string) => ({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
});

export const getAuthHeadersWithoutContentType = (token: string) => ({
    'Authorization': `Bearer ${token}`,
});
