'use client';

import { useState, useEffect } from 'react';
import {
    courseService,
    bannerService,
    subjectService,
    premiumService,
} from '@/services';
import { Bell, ChevronRight, FlaskConical, Gift, Lock, Mic, Sparkles, Stethoscope, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { usePremiumVisibility } from '@/lib/premium-visibility';
import BannerSlider from '@/components/student/BannerSlider';
import { firstName, timeOfDayGreeting } from '@/lib/format';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PremiumPackageOffer } from '@/types/mobile-api';

const TIP_KEY = 'tm-hide-free-tip';

type Chip = { label: string; kind: 'ok' | 'lock' | 'free' };

function chipClass(kind: Chip['kind']) {
    if (kind === 'ok') return 'bg-emerald-50 text-emerald-700';
    if (kind === 'free') return 'bg-emerald-50 text-emerald-600';
    return 'bg-slate-100 text-slate-500';
}

export default function AppHome() {
    const { user: authUser, isLoading: authLoading, isAuthenticated } = useAuth();
    const { showPremium } = usePremiumVisibility();
    const router = useRouter();
    const [userCourses, setUserCourses] = useState<{ user_courses: any[]; count: number }>({ user_courses: [], count: 0 });
    const [banners, setBanners] = useState<{ banners: any[]; count: number }>({ banners: [], count: 0 });
    const [subjects, setSubjects] = useState<any[]>([]);
    const [offers, setOffers] = useState<PremiumPackageOffer[]>([]);
    const [loading, setLoading] = useState(true);
    const [hideTip, setHideTip] = useState(false);

    useEffect(() => {
        try {
            setHideTip(localStorage.getItem(TIP_KEY) === '1');
        } catch {
            setHideTip(false);
        }
    }, []);

    useEffect(() => {
        if (authLoading) return;
        if (!isAuthenticated) {
            setLoading(false);
            return;
        }

        const load = async () => {
            const run = async (fn: () => Promise<any>, set: (d: any) => void) => {
                try {
                    const d = await fn();
                    if (d) set(d);
                } catch (e) {
                    console.error(e);
                }
            };
            await Promise.allSettled([
                run(() => courseService.getUserCourses(), setUserCourses),
                run(() => bannerService.getBanners(), setBanners),
                run(() => subjectService.getAll(), (d) => setSubjects(d.subjects || [])),
                run(() => premiumService.getPremium(), (d) => setOffers(d.packages || [])),
            ]);
            setLoading(false);
        };
        load();
    }, [authLoading, isAuthenticated]);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
                <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    const isUstoz = !!authUser?.is_ustoz;
    const activeIds = new Set((authUser?.packages || []).filter((p) => p.is_active).map((p) => p.subject_id));
    const name = firstName(authUser?.name) || 'Foydalanuvchi';
    const greet = timeOfDayGreeting();
    const initial = name.charAt(0).toUpperCase();

    const iconFor = (n: string) => {
        const s = (n || '').toLowerCase();
        if (s.includes('preklinik')) return { Icon: FlaskConical, tile: 'bg-sky-50 text-sky-600' };
        if (s.includes('klinik')) return { Icon: Stethoscope, tile: 'bg-violet-50 text-violet-600' };
        if (s.includes('fundamental')) return { Icon: Stethoscope, tile: 'bg-teal-50 text-teal-600' };
        return { Icon: Stethoscope, tile: 'bg-indigo-50 text-indigo-600' };
    };

    const sections: {
        key: string;
        name: string;
        desc: string;
        href: string;
        Icon: typeof Stethoscope;
        tile: string;
        chip: Chip;
    }[] = [...subjects]
        .sort((a, b) => (a.order_num ?? 0) - (b.order_num ?? 0))
        .map((s) => {
            const offer = offers.find((o) => o.subject_id === s.id);
            const ownedCount = (userCourses.user_courses || []).filter(
                (c: any) => c.subject_id === s.id || c.subject?.id === s.id
            ).length;
            const open = isUstoz || !!offer?.is_active || activeIds.has(s.id);
            const { Icon, tile } = iconFor(s.name);
            const nFan = s.total_courses;
            return {
                key: s.id,
                name: s.name,
                desc:
                    s.description ||
                    (nFan != null ? `${nFan} fan` : ''),
                href: `/courses?subject=${s.id}`,
                Icon,
                tile,
                chip: open
                    ? { kind: 'ok' as const, label: ownedCount > 0 ? `${ownedCount} ta fan` : 'Ochiq' }
                    : { kind: 'lock' as const, label: 'Qulf' },
            };
        });

    sections.push({
        key: 'podcasts',
        name: 'Podkastlar',
        desc: 'Talaba va shifokorlar uchun',
        href: '/podcasts',
        Icon: Mic,
        tile: 'bg-violet-50 text-violet-600',
        chip: { kind: 'free', label: 'Bepul' },
    });
    sections.push({
        key: 'free',
        name: 'Bepul darslar',
        desc: 'Har fandan demo mavzular, obunasiz',
        href: '/courses?subject=free',
        Icon: Gift,
        tile: 'bg-emerald-50 text-emerald-600',
        chip: { kind: 'free', label: 'Bepul' },
    });

    const dismissTip = () => {
        setHideTip(true);
        try {
            localStorage.setItem(TIP_KEY, '1');
        } catch {
            /* ignore */
        }
    };

    return (
        <div className="lg:grid lg:grid-cols-2 lg:gap-10 lg:items-start space-y-5 lg:space-y-0">
            <div className="space-y-4">
                {/* Tablet / laptop greeting (phone uses the app header) */}
                <div className="hidden md:flex items-center gap-3">
                    <Link
                        href="/profile"
                        className="w-12 h-12 rounded-full bg-primary/10 text-primary font-black text-lg flex items-center justify-center overflow-hidden shrink-0"
                    >
                        {authUser?.image_url ? (
                            <img src={authUser.image_url} alt={name} className="w-full h-full object-cover" />
                        ) : (
                            initial
                        )}
                    </Link>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm text-slate-500 leading-tight">{greet},</p>
                        <p className="font-black text-slate-900 text-2xl leading-tight truncate">{name}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.push('/notifications')}
                        aria-label="Bildirishnomalar"
                        className="lg:hidden w-11 h-11 rounded-full bg-white shadow-soft text-slate-600 flex items-center justify-center relative"
                    >
                        <Bell size={20} />
                    </button>
                </div>

                {!hideTip && (
                    <div className="flex items-start gap-3 rounded-2xl bg-primary/10 px-4 py-3">
                        <span className="w-9 h-9 rounded-xl bg-white text-primary flex items-center justify-center shrink-0">
                            <Sparkles size={18} />
                        </span>
                        <p className="flex-1 text-sm text-slate-700 font-medium leading-snug pt-1">
                            <b className="text-slate-900">Yangi bo‘lim: Bepul darslar</b>
                            <br />
                            Har fandan demo mavzularni obunasiz ko‘ring
                        </p>
                        <button type="button" onClick={dismissTip} aria-label="Yopish" className="text-slate-400 hover:text-slate-700 p-1">
                            <X size={16} />
                        </button>
                    </div>
                )}

                {banners?.banners?.some((b: any) => showPremium || b.target?.type !== 'premium') && (
                    <div className="rounded-[1.75rem] overflow-hidden">
                        <BannerSlider banners={banners.banners} showPremium={showPremium} />
                    </div>
                )}
            </div>

            <section>
                <h2 className="text-[15px] font-semibold text-slate-400 mb-3 px-1">Bo‘limlar</h2>
                <div className="space-y-2.5">
                    {sections.map((item) => {
                        const Icon = item.Icon;
                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className="flex items-center gap-3 bg-white rounded-[1.35rem] px-3.5 py-3 shadow-soft border border-slate-100/80 hover:border-primary/25 transition-colors"
                            >
                                <span className={`w-12 h-12 rounded-2xl ${item.tile} flex items-center justify-center shrink-0`}>
                                    <Icon size={22} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-bold text-slate-900 leading-snug truncate">{item.name}</span>
                                    {item.desc && (
                                        <span className="block text-[13px] text-slate-500 truncate">{item.desc}</span>
                                    )}
                                </span>
                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${chipClass(item.chip.kind)}`}>
                                    {item.chip.kind === 'lock' && <Lock size={11} />}
                                    {item.chip.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
