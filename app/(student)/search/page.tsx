'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, Search } from 'lucide-react';
import { courseService, subjectService } from '@/services';

const RECENT_KEY = 'tm-recent-search';

export default function SearchPage() {
    const [q, setQ] = useState('');
    const [recent, setRecent] = useState<string[]>([]);
    const [courses, setCourses] = useState<any[]>([]);
    const [subjects, setSubjects] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(RECENT_KEY);
            if (raw) setRecent(JSON.parse(raw).slice(0, 8));
        } catch {
            /* ignore */
        }
    }, []);

    useEffect(() => {
        const v = q.trim();
        if (!v) {
            setCourses([]);
            setSubjects([]);
            setLoading(false);
            return;
        }
        setLoading(true);
        const t = setTimeout(async () => {
            try {
                const [c, s] = await Promise.all([
                    courseService.getCourses({ name: v, limit: 12 }),
                    subjectService.getAll({ name: v }),
                ]);
                setCourses(c.courses || []);
                setSubjects(s.subjects || []);
                try {
                    const next = [v, ...recent.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 8);
                    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
                    setRecent(next);
                } catch {
                    /* ignore */
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        }, 300);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight mb-4">Qidiruv</h1>
            <label className="flex items-center gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-soft focus-within:border-primary/40">
                <Search size={20} className="text-slate-400 shrink-0" />
                <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Fan, mavzu yoki kurs"
                    className="flex-1 bg-transparent outline-none text-slate-900 font-medium placeholder:text-slate-400"
                    autoComplete="off"
                    aria-label="Qidiruv"
                />
            </label>

            {!q.trim() && (
                <div className="mt-6">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Oxirgi qidiruvlar</p>
                    {recent.length === 0 ? (
                        <p className="text-sm text-slate-500">Yozishni boshlang.</p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {recent.map((x) => (
                                <button
                                    key={x}
                                    type="button"
                                    onClick={() => setQ(x)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-sm font-semibold text-slate-600"
                                >
                                    <Clock size={14} /> {x}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {q.trim() && (
                <div className="mt-6 space-y-5">
                    {loading && <p className="text-sm text-slate-400">Qidirilmoqda…</p>}
                    {!loading && courses.length === 0 && subjects.length === 0 && (
                        <p className="text-sm text-slate-500">Hech narsa topilmadi.</p>
                    )}
                    {subjects.length > 0 && (
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Fanlar</p>
                            <div className="space-y-2">
                                {subjects.map((s) => (
                                    <Link
                                        key={s.id}
                                        href={`/courses?subject=${s.id}`}
                                        className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 border border-slate-100 shadow-soft"
                                    >
                                        <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                            <BookOpen size={18} />
                                        </span>
                                        <span className="font-bold text-slate-900">{s.name}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                    {courses.length > 0 && (
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Kurslar</p>
                            <div className="space-y-2">
                                {courses.map((c) => (
                                    <Link
                                        key={c.id}
                                        href={`/courses/${c.id}`}
                                        className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 border border-slate-100 shadow-soft"
                                    >
                                        <span className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                                            {c.image_url ? (
                                                <img src={c.image_url} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <BookOpen size={18} className="m-auto text-slate-400" />
                                            )}
                                        </span>
                                        <span className="font-bold text-slate-900 truncate">{c.name}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
