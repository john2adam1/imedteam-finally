'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { premiumService } from '@/services';

interface PremiumVisibilityContextValue {
    showPremium: boolean;
    isLoading: boolean;
    refreshVisibility: () => Promise<void>;
}

const STORAGE_PREFIX = 'tm-premium-visibility:';
const REFRESH_COOLDOWN_MS = 5000;

const PremiumVisibilityContext = createContext<PremiumVisibilityContextValue>({
    showPremium: false,
    isLoading: false,
    refreshVisibility: async () => {},
});

function readCachedVisibility(userId: string): boolean | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
        if (raw === 'true') return true;
        if (raw === 'false') return false;
    } catch {
        /* ignore storage errors */
    }
    return null;
}

function writeCachedVisibility(userId: string, value: boolean): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(`${STORAGE_PREFIX}${userId}`, value ? 'true' : 'false');
    } catch {
        /* ignore storage errors */
    }
}

export function PremiumVisibilityProvider({ children }: { children: React.ReactNode }) {
    const { user, isAuthenticated, isLoading: authLoading } = useAuth();
    const userId = user?.id || null;

    const [showPremium, setShowPremium] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const lastFetchAtRef = useRef<number>(0);

    const fetchVisibility = useCallback(
        async (force = false) => {
            if (!userId) {
                setShowPremium(false);
                return;
            }
            const now = Date.now();
            if (!force && now - lastFetchAtRef.current < REFRESH_COOLDOWN_MS) {
                return;
            }
            lastFetchAtRef.current = now;

            setIsLoading(true);
            try {
                const res = await premiumService.getVisibility();
                const allowed = Boolean(res?.show_premium);
                setShowPremium(allowed);
                writeCachedVisibility(userId, allowed);
            } catch {
                // Keep cached value if present; otherwise stay false (safe default)
                const cached = readCachedVisibility(userId);
                setShowPremium(cached ?? false);
            } finally {
                setIsLoading(false);
            }
        },
        [userId]
    );

    useEffect(() => {
        if (authLoading) return;
        if (!isAuthenticated || !userId) {
            setShowPremium(false);
            setIsLoading(false);
            lastFetchAtRef.current = 0;
            return;
        }

        const cached = readCachedVisibility(userId);
        setShowPremium(cached ?? false);
        void fetchVisibility(true);
    }, [authLoading, isAuthenticated, userId, fetchVisibility]);

    useEffect(() => {
        if (!isAuthenticated || !userId) return;

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void fetchVisibility(false);
            }
        };

        const handleFocus = () => {
            void fetchVisibility(false);
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleFocus);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleFocus);
        };
    }, [isAuthenticated, userId, fetchVisibility]);

    const refreshVisibility = useCallback(() => fetchVisibility(true), [fetchVisibility]);

    return (
        <PremiumVisibilityContext.Provider value={{ showPremium, isLoading, refreshVisibility }}>
            {children}
        </PremiumVisibilityContext.Provider>
    );
}

export function usePremiumVisibility() {
    return useContext(PremiumVisibilityContext);
}
