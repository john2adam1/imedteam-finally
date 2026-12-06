import { BannerPageKey, BannerTarget } from '@/types/mobile-api';

export type ResolvedBannerTarget =
    | { kind: 'internal'; href: string }
    | { kind: 'external'; url: string }
    | { kind: 'none' };

const PAGE_ROUTE_MAP: Record<BannerPageKey, string> = {
    home: '/dashboard',
    my_courses: '/courses?tab=my',
    rating: '/leaderboard',
    subjects: '/courses',
    free_courses: '/courses?subject=free',
    notifications: '/notifications',
    profile: '/profile',
};

function isSafeExternalUrl(raw?: string): raw is string {
    if (!raw) return false;
    try {
        const u = new URL(raw);
        return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * Resolves a BannerTarget (or legacy link_url) into an in-app route, external URL, or non-clickable state.
 * Unknown target types or page keys degrade safely to { kind: 'none' }.
 */
export function resolveBannerTarget(
    target?: BannerTarget | null,
    legacyLinkUrl?: string,
    showPremium = true
): ResolvedBannerTarget {
    if (!target) {
        return isSafeExternalUrl(legacyLinkUrl)
            ? { kind: 'external', url: legacyLinkUrl }
            : { kind: 'none' };
    }

    switch (target.type) {
        case 'course':
            return 'id' in target && target.id
                ? { kind: 'internal', href: `/courses/${target.id}` }
                : { kind: 'none' };
        case 'lesson':
            return 'id' in target && target.id
                ? { kind: 'internal', href: `/lessons/${target.id}` }
                : { kind: 'none' };
        case 'subject':
            return 'id' in target && target.id
                ? { kind: 'internal', href: `/courses?subject=${target.id}` }
                : { kind: 'none' };
        case 'page': {
            const page = 'page' in target ? target.page : '';
            const href = PAGE_ROUTE_MAP[page as BannerPageKey];
            return href ? { kind: 'internal', href } : { kind: 'none' };
        }
        case 'premium': {
            if (!showPremium) return { kind: 'none' };
            const id = 'id' in target ? target.id : undefined;
            return {
                kind: 'internal',
                href: id ? `/premium?subject=${id}` : '/premium',
            };
        }
        case 'url': {
            const url = 'url' in target ? target.url : undefined;
            return isSafeExternalUrl(url) ? { kind: 'external', url } : { kind: 'none' };
        }
        case 'none':
        default:
            return { kind: 'none' };
    }
}
