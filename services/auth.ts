// Authentication Service
// Handles user login, registration, and password management

import { apiClient, setAuthTokens, removeAuthToken } from '@/lib/api-client';
import {
    UserCheckReq,
    UserCheckRes,
    UserLoginReq,
    TokenRes,
    ChangePasswordBody,
    OtpSendReq,
    OtpSendRes,
    OtpConfirmReq,
    RefreshTokenRes,
} from '@/types/mobile-api';

export const authService = {
    /**
     * Check if user has an account
     */
    checkUser: async (data: UserCheckReq): Promise<UserCheckRes> => {
        return apiClient<UserCheckRes>('/auth/user/check', {
            method: 'POST',
            body: JSON.stringify(data),
            requiresAuth: false,
        });
    },

    /**
     * Login user and store token
     */
    login: async (data: UserLoginReq): Promise<TokenRes> => {
        const response = await apiClient<TokenRes>('/auth/user/login', {
            method: 'POST',
            body: JSON.stringify(data),
            requiresAuth: false,
        });

        if (response.access_token) {
            setAuthTokens(response.access_token, response.refresh_token);
        }

        return response;
    },

    /**
     * OTP Send - Sends confirmation code via SMS (or legacy email/telegram)
     */
    otpSend: async (data: OtpSendReq): Promise<OtpSendRes> => {
        const res = await apiClient<OtpSendRes | string>('/auth/user/otp/send', {
            method: 'POST',
            body: JSON.stringify(data),
            requiresAuth: false,
        });
        if (typeof res === 'string') {
            return { message: res };
        }
        return res || {};
    },

    /**
     * OTP Confirm - Verifies confirmation code
     */
    otpConfirm: async (data: OtpConfirmReq): Promise<TokenRes> => {
        const response = await apiClient<TokenRes>('/auth/user/otp/confirm', {
            method: 'POST',
            body: JSON.stringify(data),
            requiresAuth: false,
        });

        if (response.access_token) {
            setAuthTokens(response.access_token, response.refresh_token);
        }

        return response;
    },

    /**
     * Refresh access token using refresh_token
     */
    refreshToken: async (refreshToken: string): Promise<RefreshTokenRes> => {
        const response = await apiClient<RefreshTokenRes>('/auth/user/refresh', {
            method: 'POST',
            body: JSON.stringify({ refresh_token: refreshToken }),
            requiresAuth: false,
        });

        if (response.access_token) {
            setAuthTokens(response.access_token, response.refresh_token);
        }

        return response;
    },

    /**
     * Change user password (deprecated)
     */
    changePassword: async (data: ChangePasswordBody): Promise<string> => {
        return apiClient<string>('/auth/password/change', {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    },

    /**
     * Logout user and remove token
     */
    logout: (): void => {
        removeAuthToken();
    },
};
