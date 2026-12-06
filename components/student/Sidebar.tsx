'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { BRAND_NAME } from '@/lib/brand';
import { NAV_ITEMS, isNavActive } from '@/lib/nav';
import { cn } from '@/lib/utils';

/**
 * Tablet (md–lg): icon rail like the TZ prototype. Laptop uses TopNav.
 */
export default function Sidebar() {
    const pathname = usePathname() || '';

    return (
        <aside className="hidden md:flex lg:hidden fixed inset-y-0 left-0 z-30 w-[84px] bg-white border-r border-slate-200 flex-col items-center h-screen overflow-hidden pt-4 pb-4">
            <Link href="/dashboard" className="mb-3 w-10 h-10 relative">
                <Image src="/assets/logo.png" alt={BRAND_NAME} fill className="object-contain" priority />
            </Link>

            <nav className="flex-1 w-full px-1.5 space-y-0.5 overflow-y-auto no-scrollbar" aria-label="Asosiy menyu">
                {NAV_ITEMS.map((item) => {
                    const active = isNavActive(item.href, pathname);
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            title={item.name}
                            className={cn(
                                'flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[10px] font-semibold transition-colors',
                                active ? 'text-primary' : 'text-slate-400 hover:text-slate-700'
                            )}
                        >
                            <span
                                className={cn(
                                    'w-10 h-10 rounded-2xl flex items-center justify-center',
                                    active ? 'bg-primary/10 text-primary' : 'text-slate-400'
                                )}
                            >
                                <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
                            </span>
                            {item.name}
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
}
