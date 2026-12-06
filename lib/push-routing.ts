import { BannerTarget } from '@/types/mobile-api';
import { resolveBannerTarget } from './banner-routing';

export function pathForPushData(
    data?: { type?: string; course_id?: string; target?: BannerTarget } | null
): string {
    if (data?.target) {
        const resolved = resolveBannerTarget(data.target);
        if (resolved.kind === 'internal') return resolved.href;
    }

    const type = data?.type;
    const courseId = data?.course_id;

    if (type === 'inactive_reminder') return '/dashboard';
    if (type === 'payment_success') {
        return courseId ? `/courses/${courseId}` : '/premium';
    }
    if (type === 'payment_failed') return '/premium';
    return '/notifications';
}
