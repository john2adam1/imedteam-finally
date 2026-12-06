'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardList, ChevronRight } from 'lucide-react';
import { profileService } from '@/services';
import { TestHistoryItem, TestHistoryRes } from '@/types/mobile-api';
import { formatUntil } from '@/lib/premium';
import { withCourse } from '@/lib/celebrate';

function percentTone(pct: number) {
    if (pct >= 80) return 'bg-emerald-50 text-emerald-700';
    if (pct >= 50) return 'bg-amber-50 text-amber-700';
    return 'bg-red-50 text-red-600';
}

export default function TestsPage() {
    const [data, setData] = useState<TestHistoryRes | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        profileService
            .getTestHistory({ page: 1, limit: 50 })
            .then((res) => {
                if (!cancelled) setData(res);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Testlarni yuklab bo‘lmadi');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const items: TestHistoryItem[] = data?.data || [];

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight mb-6">Testlar</h1>

            {loading && (
                <div className="flex justify-center py-20">
                    <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                </div>
            )}

            {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

            {!loading && !error && items.length === 0 && (
                <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-10 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
                        <ClipboardList size={26} />
                    </div>
                    <p className="font-black text-slate-900 mb-1">Hali test ishlanmagan</p>
                    <p className="text-sm text-slate-500 mb-5">Dars ichidagi testdan boshlang. Ishlangan testlar shu yerda chiqadi.</p>
                    <Link href="/dashboard" className="inline-flex font-bold text-primary">
                        Asosiy sahifaga
                    </Link>
                </div>
            )}

            {!loading && items.length > 0 && (
                <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">
                        Ishlangan testlar
                        {data?.summary ? ` · o‘rtacha ${Math.round(data.summary.average_percent)}%` : ''}
                    </p>
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-soft divide-y divide-slate-100 overflow-hidden">
                        {items.map((item) => {
                            const pct = Math.round(item.best_percent);
                            const href = withCourse(
                                `/lessons/${item.lesson_id}/quiz/${item.test_id}?attempt=${item.last_attempt_id}`,
                                item.course_id
                            );
                            const retryHref = withCourse(
                                `/lessons/${item.lesson_id}/quiz/${item.test_id}`,
                                item.course_id
                            );
                            return (
                                <div key={item.test_id} className="flex items-stretch">
                                    <Link href={href} className="flex-1 flex items-center gap-3 px-4 py-3.5 min-w-0 hover:bg-slate-50">
                                        <span className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-black shrink-0 ${percentTone(pct)}`}>
                                            {pct}%
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block font-bold text-slate-900 truncate">{item.test_title}</span>
                                            <span className="block text-xs text-slate-500 truncate">
                                                {item.course_name} · {formatUntil(item.last_finished_at)} · {item.attempts} urinish
                                            </span>
                                        </span>
                                        <ChevronRight size={16} className="text-slate-300 shrink-0" />
                                    </Link>
                                    <Link
                                        href={retryHref}
                                        className="px-3 flex items-center text-xs font-bold text-primary border-l border-slate-100 hover:bg-primary/5 shrink-0"
                                    >
                                        Qayta
                                    </Link>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
