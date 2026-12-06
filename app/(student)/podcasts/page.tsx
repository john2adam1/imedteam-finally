'use client';

import { Headphones } from 'lucide-react';

export default function PodcastsPage() {
    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Podkastlar</h1>
            <p className="text-slate-500 mt-1 mb-8">Bepul · obunasiz tinglang</p>
            <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mx-auto mb-4">
                    <Headphones size={26} />
                </div>
                <p className="font-black text-slate-900 mb-1">Hozircha podkast yo‘q</p>
                <p className="text-sm text-slate-500">
                    Backendda alohida podkast endpointi yo‘q. Epizodlar chiqishi bilan shu yerda ochiladi.
                </p>
            </div>
        </div>
    );
}
