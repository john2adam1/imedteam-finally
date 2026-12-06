// Banner Service
// Handles banner operations

import { apiClient } from '@/lib/api-client';
import { getMediaUrl } from '@/lib/utils';
import { BannerBackground, BannerMobile, BannerMobileList, BannerMobileRes } from '@/types/mobile-api';

function isCurrentlyActive(b: BannerMobile): boolean {
    if (b.is_active === false) return false;
    const now = Date.now();
    if (b.starts_at) {
        const start = Date.parse(b.starts_at);
        if (!Number.isNaN(start) && now < start) return false;
    }
    if (b.ends_at) {
        const end = Date.parse(b.ends_at);
        if (!Number.isNaN(end) && now > end) return false;
    }
    return true;
}

function normalizeBanner(b: any): BannerMobile {
    let background: BannerBackground | undefined = b.background;
    if (background?.type === 'image' && background.image_url) {
        background = { ...background, image_url: getMediaUrl(background.image_url) };
    }

    return {
        ...b,
        image_url: b.image_url ? getMediaUrl(b.image_url) : undefined,
        artwork_url: b.artwork_url ? getMediaUrl(b.artwork_url) : undefined,
        background,
    };
}

export const bannerService = {
    /**
     * Get all active banners sorted by order_num
     */
    getBanners: async (): Promise<BannerMobileList> => {
        const response = await apiClient<any>('/banner');

        const getArray = (data: any, key: string): any[] => {
            if (Array.isArray(data)) return data;
            if (!data || typeof data !== 'object') return [];

            if (Array.isArray(data.data)) return data.data;
            if (Array.isArray(data[key])) return data[key];
            if (Array.isArray(data.items)) return data.items;

            if (data.data && typeof data.data === 'object') {
                if (Array.isArray(data.data[key])) return data.data[key];
                if (Array.isArray(data.data.items)) return data.data.items;
            }

            return [];
        };

        const banners = getArray(response, 'banners')
            .map(normalizeBanner)
            .filter(isCurrentlyActive)
            .sort((a, b) => (a.order_num ?? 0) - (b.order_num ?? 0));

        return {
            banners,
            count: banners.length,
        };
    },

    /**
     * Get banner by ID
     */
    getBannerById: async (id: string): Promise<BannerMobileRes> => {
        const response = await apiClient<any>(`/banner/${id}`);
        const raw = response?.data || response;
        return normalizeBanner(raw);
    },
};
