'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { profileService } from '@/services';
import { Phone, RefreshCw, Send, User, ShieldCheck } from 'lucide-react';

type Step = 'phone' | 'otp' | 'register';

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function normalizeE164(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits ? `+${digits}` : '+';
}

function isValidE164(phone: string): boolean {
  if (/^\+998\d{9}$/.test(phone)) return true;
  return /^\+[1-9]\d{8,14}$/.test(phone) && !phone.startsWith('+998');
}

function mapAuthError(message?: string): string {
  const normalized = (message || '').toLowerCase().trim();
  if (normalized.includes('invalid phone number')) {
    return 'Telefon raqam noto‘g‘ri formatda (+998901234567)';
  }
  if (normalized.includes('too many requests')) {
    return 'Biroz kuting, qayta yuborish vaqti hali tugamadi';
  }
  if (normalized.includes('daily limit reached')) {
    return 'Bugungi SMS limiti tugadi. Ertaga qayta urinib ko‘ring';
  }
  if (normalized.includes('invalid code')) {
    return 'Tasdiqlash kodi noto‘g‘ri kiritildi';
  }
  if (normalized.includes('code expired')) {
    return 'Kod muddati tugagan. Yangi kod so‘rang';
  }
  if (normalized.includes('too many attempts')) {
    return 'Juda ko‘p noto‘g‘ri urinish. Yangi kod so‘rang';
  }
  return message || 'Xatolik yuz berdi. Iltimos qayta urinib ko‘ring.';
}

function LoginContent() {
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('+998');
  const [otp, setOtp] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [attemptsExhausted, setAttemptsExhausted] = useState(false);

  const { otpSend, otpConfirm, refreshUser } = useAuth();
  const router = useRouter();
  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    const savedIdentifier = localStorage.getItem('auth_identifier');
    if (savedIdentifier && savedIdentifier.startsWith('+') && !savedIdentifier.includes('@')) {
      setPhone(normalizeE164(savedIdentifier));
    }

    const stepParam = searchParams.get('step');
    if (stepParam === 'register') {
      setStep('register');
    } else {
      setStep('phone');
    }
  }, [searchParams]);

  useEffect(() => {
    if (mounted && step === 'otp' && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [step, mounted]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  if (!mounted) return null;

  const cleanPhone = normalizeE164(phone);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidE164(cleanPhone)) {
      setError('Telefon raqamingizni to‘g‘ri formatda kiriting (+998901234567)');
      return;
    }

    if (!acceptedTerms) {
      setError('Iltimos, ommaviy oferta shartlarini qabul qiling');
      return;
    }

    setIsLoading(true);
    localStorage.setItem('auth_identifier', cleanPhone);

    try {
      const res = await otpSend(cleanPhone, 'sms');
      setResendSeconds(res?.resend_after_sec ?? 60);
      setOtp('');
      setAttemptsExhausted(false);
      setStep('otp');
    } catch (err: any) {
      console.error('SMS OTP send error:', err);
      setError(mapAuthError(err?.message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6 || attemptsExhausted) return;

    setError('');
    setIsLoading(true);

    try {
      const { isNewUser } = await otpConfirm(cleanPhone, otp, 'sms');
      if (isNewUser) {
        setStep('register');
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      console.error('OTP confirmation error:', err);
      const rawMsg = (err?.message || '').toLowerCase();
      if (rawMsg.includes('too many attempts') || rawMsg.includes('code expired')) {
        setAttemptsExhausted(true);
        setResendSeconds(0);
      }
      setError(mapAuthError(err?.message));
      setOtp('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendSeconds > 0 || isLoading) return;
    setError('');
    setIsLoading(true);
    try {
      const res = await otpSend(cleanPhone, 'sms');
      setResendSeconds(res?.resend_after_sec ?? 60);
      setAttemptsExhausted(false);
      setOtp('');
      otpInputRef.current?.focus();
    } catch (err: any) {
      setError(mapAuthError(err?.message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const combinedName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    if (!combinedName) return;

    setError('');
    setIsLoading(true);

    try {
      await profileService.updateProfile({ name: combinedName });
      await refreshUser();
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err?.message || 'Ma’lumotlarni saqlashda xatolik');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2.5rem] bg-primary/10 text-primary mb-5 animate-float">
          {step === 'phone' && <Phone size={36} />}
          {step === 'otp' && <ShieldCheck size={38} />}
          {step === 'register' && <User size={38} />}
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-2.5 tracking-tight">
          {step === 'phone' && 'Kirish'}
          {step === 'otp' && 'Tasdiqlash kodi'}
          {step === 'register' && 'Keling, tanishamiz'}
        </h1>
        <p className="text-gray-500 font-medium px-2">
          {step === 'phone' && 'Telefon raqamingizni kiriting — SMS orqali 6 xonali kod yuboramiz'}
          {step === 'otp' && `${cleanPhone} raqamiga yuborilgan 6 xonali SMS kodni kiriting`}
          {step === 'register' && 'Platformaga xush kelibsiz! Ism va familiyangizni kiriting.'}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm font-medium flex items-center gap-3 animate-shake shadow-sm">
          <span className="text-lg">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {step === 'phone' && (
        <form onSubmit={handlePhoneSubmit} className="space-y-6">
          <div className="relative group">
            <label htmlFor="phone-input" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
              Telefon raqam
            </label>
            <div className="relative">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors">
                <Phone size={20} />
              </div>
              <input
                id="phone-input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                autoFocus
                maxLength={16}
                value={phone}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || val === '+') {
                    setPhone('+');
                  } else {
                    setPhone(normalizeE164(val).slice(0, 16));
                  }
                }}
                className="w-full pl-14 pr-6 py-5 rounded-3xl border-2 border-slate-100 focus:border-primary/20 focus:ring-8 focus:ring-primary/5 outline-none transition-all font-bold text-gray-800 bg-slate-50 focus:bg-white text-lg tracking-wide placeholder:text-gray-300"
                placeholder="+998901234567"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 px-1">
            <input
              type="checkbox"
              id="terms"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="w-5 h-5 rounded border-2 border-slate-200 text-primary focus:ring-primary cursor-pointer"
            />
            <label htmlFor="terms" className="text-sm font-medium text-gray-500 cursor-pointer select-none">
              Men{' '}
              <Link
                href="/offerta"
                className="underline decoration-primary/30 underline-offset-4 decoration-2 hover:text-primary transition-colors"
              >
                ommaviy oferta
              </Link>{' '}
              shartlarini qabul qilaman
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading || !isValidE164(cleanPhone)}
            className="w-full py-5 rounded-3xl font-black shadow-2xl shadow-primary/30 bg-primary hover:bg-primary-600 text-white transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-lg"
          >
            {isLoading ? (
              <RefreshCw className="animate-spin" size={24} />
            ) : (
              <>
                SMS kod olish
                <Send size={20} />
              </>
            )}
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleOtpSubmit} className="space-y-7">
          <div>
            <input
              ref={otpInputRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              required
              maxLength={6}
              disabled={attemptsExhausted}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full px-6 py-6 rounded-3xl border-2 border-slate-100 focus:border-primary/20 focus:ring-8 focus:ring-primary/5 outline-none transition-all text-center text-4xl tracking-[0.3em] font-black text-gray-900 bg-slate-50 focus:bg-white shadow-inner placeholder:text-gray-200 placeholder:text-2xl placeholder:tracking-normal placeholder:font-bold disabled:opacity-50"
              placeholder="••••••"
              autoFocus
            />
          </div>

          <div className="space-y-3">
            <button
              type="submit"
              disabled={isLoading || otp.length !== 6 || attemptsExhausted}
              className="w-full py-5 bg-primary text-white rounded-3xl font-black shadow-2xl shadow-primary/30 hover:bg-primary-600 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3 text-lg"
            >
              {isLoading ? <RefreshCw className="animate-spin" size={24} /> : 'Tasdiqlash'}
            </button>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={isLoading || resendSeconds > 0}
              className="w-full py-3.5 text-gray-500 font-bold hover:text-primary transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
              {resendSeconds > 0
                ? `Qayta yuborish: ${formatTimer(resendSeconds)}`
                : 'Kodni qayta yuborish'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setError('');
              setOtp('');
              setAttemptsExhausted(false);
              setStep('phone');
            }}
            className="w-full text-sm text-gray-400 font-bold hover:text-gray-600 transition-colors"
          >
            Raqamni o‘zgartirish
          </button>
        </form>
      )}

      {step === 'register' && (
        <form onSubmit={handleRegisterSubmit} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="first-name" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Ism
              </label>
              <input
                id="first-name"
                type="text"
                required
                autoFocus
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-6 py-4 rounded-3xl border-2 border-slate-100 focus:border-primary/20 focus:ring-8 focus:ring-primary/5 outline-none transition-all font-bold text-gray-800 bg-slate-50 focus:bg-white text-lg"
                placeholder="Madina"
              />
            </div>

            <div>
              <label htmlFor="last-name" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Familiya
              </label>
              <input
                id="last-name"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-6 py-4 rounded-3xl border-2 border-slate-100 focus:border-primary/20 focus:ring-8 focus:ring-primary/5 outline-none transition-all font-bold text-gray-800 bg-slate-50 focus:bg-white text-lg"
                placeholder="Rahimova"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !firstName.trim()}
            className="w-full py-5 bg-primary text-white rounded-3xl font-black shadow-2xl shadow-primary/30 hover:bg-primary-600 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3 text-lg"
          >
            {isLoading ? <RefreshCw className="animate-spin" size={24} /> : 'Davom etish'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20">
          <RefreshCw className="animate-spin text-primary" size={40} />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
