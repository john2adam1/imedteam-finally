import { Home, Trophy, User, ClipboardList, Search } from 'lucide-react';

/**
 * TZ 2.1 tab bar: Asosiy, Testlar, Qidiruv, Reyting, Profil.
 * Bildirishnomalar header’da; Chiqish profil’da.
 */
export const NAV_ITEMS = [
    { name: 'Asosiy', href: '/dashboard', icon: Home },
    { name: 'Testlar', href: '/tests', icon: ClipboardList },
    { name: 'Qidiruv', href: '/search', icon: Search },
    { name: 'Reyting', href: '/leaderboard', icon: Trophy },
    { name: 'Profil', href: '/profile', icon: User },
];

/** Laptop topnav: Profil avatarda. */
export const TOPNAV_ITEMS = NAV_ITEMS.filter((item) => item.href !== '/profile');

export function isNavActive(href: string, pathname: string): boolean {
    const [path] = href.split('?');
    if (path === '/dashboard') return pathname === '/dashboard';
    if (path === '/tests') {
        return pathname === '/tests' || pathname.includes('/quiz/');
    }
    return pathname === path || pathname.startsWith(path + '/');
}

export function isImmersivePath(pathname: string): boolean {
    return pathname.startsWith('/lessons');
}
