'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { isVideoUrl } from '@/lib/utils';
import { BannerMobile } from '@/types/mobile-api';
import { resolveBannerTarget } from '@/lib/banner-routing';

interface BannerSliderProps {
    banners: BannerMobile[];
    showPremium?: boolean;
}

const DEFAULT_GRADIENT = 'linear-gradient(120deg, #0B1D4F, #1E56D6 60%, #31D0FC)';

function getBackgroundStyle(banner: BannerMobile): string | undefined {
    if (banner.background?.type === 'gradient' && banner.background.colors?.length) {
        const angle = banner.background.angle ?? 120;
        return `linear-gradient(${angle}deg, ${banner.background.colors.join(', ')})`;
    }
    if (!banner.background && !banner.image_url) {
        return DEFAULT_GRADIENT;
    }
    return undefined;
}

export default function BannerSlider({ banners, showPremium = true }: BannerSliderProps) {
    const router = useRouter();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);

    const visibleBanners = banners.filter((b) => {
        if (!showPremium && b.target?.type === 'premium') return false;
        return true;
    });

    const safeIndex = visibleBanners.length > 0 ? currentIndex % visibleBanners.length : 0;

    const nextSlide = useCallback(() => {
        if (visibleBanners.length <= 1) return;
        setCurrentIndex((prev) => (prev + 1) % visibleBanners.length);
    }, [visibleBanners.length]);

    const prevSlide = useCallback(() => {
        if (visibleBanners.length <= 1) return;
        setCurrentIndex((prev) => (prev - 1 + visibleBanners.length) % visibleBanners.length);
    }, [visibleBanners.length]);

    useEffect(() => {
        if (!isAutoPlaying || visibleBanners.length <= 1) return;
        const interval = setInterval(nextSlide, 5000);
        return () => clearInterval(interval);
    }, [isAutoPlaying, nextSlide, visibleBanners.length]);

    if (visibleBanners.length === 0) return null;

    const handleBannerActivate = (banner: BannerMobile) => {
        const resolved = resolveBannerTarget(banner.target, banner.link_url, showPremium);
        if (resolved.kind === 'internal') {
            router.push(resolved.href);
        } else if (resolved.kind === 'external') {
            window.open(resolved.url, '_blank', 'noopener,noreferrer');
        }
    };

    return (
        <div
            className="relative w-full overflow-hidden rounded-3xl shadow-soft transition-all duration-500 group"
            onMouseEnter={() => setIsAutoPlaying(false)}
            onMouseLeave={() => setIsAutoPlaying(true)}
        >
            <div
                className="flex transition-transform duration-700 ease-in-out"
                style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
                {visibleBanners.map((banner) => {
                    const resolved = resolveBannerTarget(banner.target, banner.link_url, showPremium);
                    const isClickable = resolved.kind !== 'none';
                    const gradientStyle = getBackgroundStyle(banner);
                    const bgImageUrl =
                        banner.background?.type === 'image'
                            ? banner.background.image_url
                            : !banner.background
                              ? banner.image_url
                              : undefined;
                    const rawCta = banner.cta_text || (!banner.target && banner.link_url ? 'Batafsil' : '');
                    const ctaLabel = rawCta.replace(/\s*→\s*$/, '').trim();

                    return (
                        <div
                            key={banner.id}
                            role={isClickable ? 'button' : undefined}
                            tabIndex={isClickable ? 0 : undefined}
                            aria-label={isClickable ? `${banner.label ? `${banner.label}: ` : ''}${banner.title}` : undefined}
                            onClick={isClickable ? () => handleBannerActivate(banner) : undefined}
                            onKeyDown={
                                isClickable
                                    ? (e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              handleBannerActivate(banner);
                                          }
                                      }
                                    : undefined
                            }
                            style={gradientStyle ? { backgroundImage: gradientStyle } : undefined}
                            className={`relative w-full flex-shrink-0 min-h-[176px] sm:min-h-[200px] md:h-[220px] lg:h-[240px] flex items-center overflow-hidden ${
                                isClickable ? 'cursor-pointer' : 'cursor-default'
                            }`}
                        >
                            {/* Background Image / Legacy Media */}
                            {bgImageUrl && (
                                <div className="absolute inset-0">
                                    {isVideoUrl(bgImageUrl) ? (
                                        <video
                                            src={bgImageUrl}
                                            className="w-full h-full object-cover"
                                            autoPlay
                                            muted
                                            loop
                                            playsInline
                                        />
                                    ) : (
                                        <img
                                            src={bgImageUrl}
                                            alt=""
                                            aria-hidden="true"
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/50 to-slate-950/15" />
                                </div>
                            )}

                            {/* Subtle decorative glow on gradient */}
                            {!bgImageUrl && (
                                <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                            )}

                            {/* Native Text Content */}
                            <div
                                className={`relative z-10 flex flex-col justify-center items-start gap-2.5 p-6 sm:p-8 md:p-10 ${
                                    banner.artwork_url ? 'max-w-[68%] sm:max-w-[64%]' : 'max-w-xl'
                                }`}
                            >
                                {banner.label && (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                                        {banner.label}
                                    </span>
                                )}

                                <h2 className="text-lg sm:text-xl md:text-2xl font-black text-white leading-snug line-clamp-3 drop-shadow-sm">
                                    {banner.title}
                                </h2>

                                {!banner.label && !ctaLabel && banner.description && (
                                    <p className="text-white/85 text-xs sm:text-sm font-medium leading-snug line-clamp-2">
                                        {banner.description}
                                    </p>
                                )}

                                {isClickable && ctaLabel && (
                                    <span className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white text-xs sm:text-sm font-bold transition-all">
                                        <span>{ctaLabel}</span>
                                        <ArrowRight size={15} />
                                    </span>
                                )}
                            </div>

                            {/* Right-side Decorative Artwork */}
                            {banner.artwork_url && (
                                <div className="pointer-events-none select-none absolute right-3 sm:right-6 md:right-10 inset-y-3 sm:inset-y-4 w-[30%] sm:w-[28%] flex items-center justify-end">
                                    <img
                                        src={banner.artwork_url}
                                        alt=""
                                        aria-hidden="true"
                                        className="max-h-full max-w-full object-contain drop-shadow-lg"
                                        onError={(e) => {
                                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Navigation Arrows & Indicators */}
            {visibleBanners.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            prevSlide();
                        }}
                        className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 backdrop-blur-md border border-white/30 items-center justify-center text-white hover:bg-white hover:text-primary transition-all active:scale-95 opacity-0 group-hover:opacity-100 shadow-lg z-20"
                        aria-label="Oldingi banner"
                    >
                        <ChevronLeft size={18} />
                    </button>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            nextSlide();
                        }}
                        className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/20 backdrop-blur-md border border-white/30 items-center justify-center text-white hover:bg-white hover:text-primary transition-all active:scale-95 opacity-0 group-hover:opacity-100 shadow-lg z-20"
                        aria-label="Keyingi banner"
                    >
                        <ChevronRight size={18} />
                    </button>

                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
                        {visibleBanners.map((b, index) => (
                            <button
                                key={b.id}
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setCurrentIndex(index);
                                }}
                                className={`h-1.5 rounded-full transition-all duration-300 ${
                                    index === safeIndex
                                        ? 'w-7 bg-white'
                                        : 'w-2 bg-white/40 hover:bg-white/60'
                                }`}
                                aria-label={`${index + 1}-bannerga o‘tish`}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
