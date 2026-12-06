'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Bell } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import BrandWordmark from '@/components/common/BrandWordmark';
import { BRAND_NAME } from '@/lib/brand';
import { TOPNAV_ITEMS, isNavActive } from '@/lib/nav';
import { cn } from '@/lib/utils';

interface TopNavProps {
    hasUnread?: boolean;
}

/** Laptop / desktop chrome (TZ 2.1 web). Hidden below lg; tablet uses the icon rail. */
export default function TopNav({ hasUnread }: TopNavProps) {
    const pathname = usePathname() || '';
    const { user } = useAuth();
    const initial = (user?.name || 'T').trim().charAt(0).toUpperCase();

    return (
        <header className="hidden lg:flex sticky top-0 z-30 h-16 items-center gap-1 border-b border-slate-200 bg-white px-6 xl:px-10">
            <Link href="/dashboard" className="flex items-center gap-2.5 mr-5 shrink-0">
                <span className="relative w-8 h-8">
                    <Image src="/assets/logo.png" alt={BRAND_NAME} fill className="object-contain" priority />
                </span>
                <BrandWordmark className="text-lg" />
            </Link>

            <nav className="flex items-center gap-0.5" aria-label="Asosiy menyu">
                {TOPNAV_ITEMS.map((item) => {
                    const active = isNavActive(item.href, pathname);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'px-3.5 py-2 rounded-xl text-[14.5px] font-semibold transition-colors',
                                active ? 'bg-primary/10 text-primary' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                            )}
                        >
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            <span className="flex-1" />

            <Link
                href="/notifications"
                aria-label="Bildirishnomalar"
                className="relative w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-50"
            >
                <Bell size={20} />
                {hasUnread && (
                    <span className="absolute top-2 right-2 w-2 h-2 bg-brand-cyan rounded-full border-2 border-white" />
                )}
            </Link>
            <Link
                href="/profile"
                aria-label="Profil"
                className="ml-1 w-9 h-9 rounded-full bg-primary/10 text-primary font-black flex items-center justify-center overflow-hidden"
            >
                {user?.image_url ? (
                    <img src={user.image_url} alt={user.name || 'Profil'} className="w-full h-full object-cover" />
                ) : (
                    initial
                )}
            </Link>
        </header>
    );
}
