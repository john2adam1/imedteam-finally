// Clean API Client for TibMentor Platform
// Uses environment-based API URL
// Supports multiple namespaces (mobile/web)

import { getCookie, setCookie, removeCookie } from './cookies';
import { ApiError } from './api-error';

// Base URL: env first, then local/dev fallback. Production URL belongs only on the server .env.
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://dev.imedteam.uz';

export interface ApiClientOptions extends RequestInit {
    requiresAuth?: boolean;
    namespace?: 'mobile' | 'web';
    /** @internal Used to prevent infinite retry loops */
    _retriedAfterRefresh?: boolean;
}

let refreshInFlight: Promise<boolean> | null = null;

function getPreferredLanguage(): string {
    if (typeof window === 'undefined') return 'uz';
    const saved = localStorage.getItem('language');
    return saved === 'uz' || saved === 'ru' || saved === 'en' ? saved : 'uz';
}

function normalizeBaseUrl(): string {
    let baseUrl = API_BASE_URL.replace(/\/$/, '');
    if (baseUrl.endsWith('/web') || baseUrl.endsWith('/api') || baseUrl.endsWith('/mobile')) {
        baseUrl = baseUrl.substring(0, baseUrl.lastIndexOf('/'));
    }
    return baseUrl;
}

async function refreshSessionToken(namespace: 'mobile' | 'web'): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;

    if (!refreshInFlight) {
        refreshInFlight = (async () => {
            try {
                const url = `${normalizeBaseUrl()}/${namespace}/auth/user/refresh`;
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept-Language': getPreferredLanguage(),
                    },
                    body: JSON.stringify({ refresh_token: refreshToken }),
                });

                if (!response.ok) return false;

                const data = await response.json().catch(() => ({}));
                if (!data?.access_token) return false;

                setAuthTokens(data.access_token, data.refresh_token);
                return true;
            } catch {
                return false;
            } finally {
                refreshInFlight = null;
            }
        })();
    }

    return refreshInFlight;
}

/**
 * Main API client for TibMentor platform
 * Handles authentication, error handling, and token management
 */
export async function apiClient<T>(
    endpoint: string,
    options: ApiClientOptions = {}
): Promise<T> {
    const { requiresAuth = true, namespace = 'mobile', _retriedAfterRefresh = false, ...fetchOptions } = options;

    getDeviceId();

    const url = `${normalizeBaseUrl()}/${namespace}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept-Language': getPreferredLanguage(),
        ...((fetchOptions.headers as Record<string, string>) || {}),
    };

    // Remove Content-Type if body is FormData (let browser set it with boundary)
    if (fetchOptions.body instanceof FormData) {
        delete headers['Content-Type'];
    }

    // Add authentication token if required
    if (requiresAuth) {
        const token = getAuthToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }

    try {
        const response = await fetch(url, {
            ...fetchOptions,
            headers,
        });

        const text = await response.text();
        let data;
        try {
            data = text ? JSON.parse(text) : {};
        } catch {
            data = { message: text };
        }

        if (response.status === 403) {
            throw new ApiError(data.message || data.error || 'Ruxsat yo\'q', 403);
        }

        if (response.status === 401) {
            const hadToken = !!headers['Authorization'];
            const canRefresh =
                requiresAuth &&
                hadToken &&
                !_retriedAfterRefresh &&
                !endpoint.includes('/auth/user/refresh');

            if (canRefresh) {
                const refreshed = await refreshSessionToken(namespace);
                if (refreshed) {
                    return apiClient<T>(endpoint, {
                        ...options,
                        _retriedAfterRefresh: true,
                    });
                }
            }

            if (hadToken) {
                removeAuthToken();
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new Event('auth:session-expired'));
                }
            }

            if (requiresAuth) {
                throw new ApiError('Sessiya muddati tugadi yoki boshqa qurilmada kirilgan', 401);
            }

            throw new ApiError(data.message || data.error || `API error: ${response.status}`, response.status);
        }

        if (!response.ok) {
            throw new ApiError(data.message || data.error || `API error: ${response.status}`, response.status);
        }

        return data as T;
    } catch (error: any) {
        const isExpectedAuthFailure =
            error.message === 'Sessiya muddati tugadi yoki boshqa qurilmada kirilgan';

        if (process.env.NODE_ENV !== 'production' && !isExpectedAuthFailure) {
            console.error(`[API Error] ${url}:`, error);
        } else if (process.env.NODE_ENV === 'production' && !isExpectedAuthFailure) {
            console.error(`[API Error]:`, error.message || 'An error occurred');
        }
        throw error;
    }
}

/**
 * Get authentication token from cookie or localStorage
 */
export function getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    return getCookie('auth_token') || localStorage.getItem('auth_token');
}

/**
 * Get refresh token from localStorage
 */
export function getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refresh_token');
}

/**
 * Store authentication token
 */
export function setAuthToken(token: string): void {
    if (typeof window === 'undefined') return;
    setCookie('auth_token', token);
    localStorage.setItem('auth_token', token);
}

/**
 * Store access and optional refresh tokens together
 */
export function setAuthTokens(accessToken: string, refreshToken?: string): void {
    if (typeof window === 'undefined') return;
    setAuthToken(accessToken);
    if (refreshToken) {
        localStorage.setItem('refresh_token', refreshToken);
    }
}

/**
 * Remove authentication token (logout)
 */
export function removeAuthToken(): void {
    if (typeof window !== 'undefined') {
        removeCookie('auth_token');
        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
    }
}

/**
 * Get or generate a unique device ID
 */
export function getDeviceId(): string | null {
    if (typeof window === 'undefined') return null;

    let deviceId = localStorage.getItem('device_id');

    if (!deviceId) {
        deviceId = crypto.randomUUID();
        localStorage.setItem('device_id', deviceId);
    }

    return deviceId;
}
