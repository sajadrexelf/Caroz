import { useEffect, useState, type FormEvent } from 'react';
import { Building2, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { Link, useRouter } from '../lib/router.tsx';
import type { DealershipProfile } from '../types/models.ts';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, dealership, loading, authError, signIn, setDealership } = useAuth();
  const { navigate } = useRouter();
  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Onboarding dealership form state (shown after sign-in if no dealership yet on register)
  const [name, setName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      if (mode === 'login') {
        navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
      } else if (dealership) {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [loading, user, dealership, mode, navigate]);

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setSigningIn(true);
    try {
      await signIn();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'ورود با گوگل ناموفق بود.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleCreateDealership = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      const res = await authFetch('/api/me/dealership', {
        method: 'POST',
        body: JSON.stringify({
          name,
          managerName,
          phone,
          city,
          address,
          logoUrl: '',
          description,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        dealership?: DealershipProfile;
        error?: string;
      };
      if (!res.ok || !data.dealership) {
        throw new Error(data.error ?? 'ثبت اطلاعات نمایشگاه ناموفق بود.');
      }
      setDealership(data.dealership);
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات نمایشگاه');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-caroz flex min-h-[calc(100vh-140px)] items-center justify-center py-12">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-[#383838] bg-[#232323] lg:grid-cols-12">
        {/* Visual Banner Side */}
        <div className="relative hidden min-h-[420px] lg:col-span-5 lg:block">
          <img
            src="/assets/aistudio/__5d493ef0.png"
            alt="ورود به شبکه نمایشگاه‌داران caroz"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#18191A]/95 via-[#18191A]/60 to-[#18191A]/30" />
          <div className="absolute inset-x-0 bottom-0 p-7">
            <p className="font-brand text-2xl font-extrabold tracking-widest text-white" dir="ltr">
              caroz
            </p>
            <p className="mt-2 text-sm font-bold leading-7 text-white">
              بازار حرفه‌ای خودرو، برای حرفه‌ای‌های این بازار
            </p>
            <p className="mt-2 text-xs leading-6 text-[#BDBDBD]">
              پس از ثبت اطلاعات نمایشگاه، درخواست عضویت شما توسط مدیریت بررسی و تایید می‌شود.
            </p>
          </div>
        </div>

        {/* Form Side */}
        <div className="p-8 sm:p-10 lg:col-span-7">
          {!user ? (
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#383838] bg-[#18191A] text-[#FF8C32]">
                {mode === 'register' ? <Building2 className="h-6 w-6" /> : <LogIn className="h-6 w-6" />}
              </div>

              <h1 className="mt-5 text-2xl font-extrabold text-white">
                {mode === 'register' ? 'ثبت‌نام نمایشگاه‌دار' : 'ورود به حساب کاربری'}
              </h1>
              <p className="mt-2 text-sm leading-7 text-[#BDBDBD]">
                {mode === 'register'
                  ? 'ابتدا با حساب گوگل خود وارد شوید و سپس اطلاعات نمایشگاه خود را جهت بررسی و تایید ثبت نمایید.'
                  : 'برای مدیریت موجودی نمایشگاه و دسترسی به داشبورد تخصصی خود وارد شوید.'}
              </p>

              {(localError || authError) && (
                <div className="mt-5 rounded-lg border border-red-500/40 bg-red-950/30 p-3.5 text-xs text-red-200">
                  {localError || authError}
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn || loading}
                className="mt-7 flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#FF8C32] px-6 text-sm font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f] disabled:opacity-60"
              >
                <ShieldCheck className="h-5 w-5" />
                <span>{signingIn ? 'در حال اتصال...' : 'ورود امن با حساب گوگل'}</span>
              </button>

              <p className="mt-6 text-center text-xs text-[#BDBDBD]">
                {mode === 'register' ? (
                  <>
                    قبلاً عضو شده‌اید؟{' '}
                    <Link to="/auth/login" className="font-semibold text-[#FF8C32] hover:underline">
                      ورود به حساب
                    </Link>
                  </>
                ) : (
                  <>
                    نمایشگاه خود را هنوز ثبت نکرده‌اید؟{' '}
                    <Link to="/auth/register" className="font-semibold text-[#FF8C32] hover:underline">
                      ثبت‌نام نمایشگاه‌دار
                    </Link>
                  </>
                )}
              </p>
            </div>
          ) : (
            <div>
              <h1 className="text-2xl font-extrabold text-white">تکمیل اطلاعات نمایشگاه</h1>
              <p className="mt-2 text-xs leading-6 text-[#BDBDBD]">
                درخواست نمایشگاه شما با وضعیت «در انتظار تایید» ثبت می‌شود و پس از بررسی ادمین فعال خواهد شد.
              </p>

              {localError && (
                <div className="mt-4 rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                  {localError}
                </div>
              )}

              <form onSubmit={handleCreateDealership} className="mt-5 space-y-3.5">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-name" className="mb-1 block text-xs text-[#BDBDBD]">نام نمایشگاه</label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-manager" className="mb-1 block text-xs text-[#BDBDBD]">نام مدیر</label>
                    <input
                      id="reg-manager"
                      type="text"
                      required
                      value={managerName}
                      onChange={(e) => setManagerName(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-phone" className="mb-1 block text-xs text-[#BDBDBD]">شماره تماس</label>
                    <input
                      id="reg-phone"
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white tabular-nums focus:border-[#FF8C32] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-city" className="mb-1 block text-xs text-[#BDBDBD]">شهر</label>
                    <input
                      id="reg-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-addr" className="mb-1 block text-xs text-[#BDBDBD]">آدرس نمایشگاه</label>
                  <input
                    id="reg-addr"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="reg-desc" className="mb-1 block text-xs text-[#BDBDBD]">معرفی کوتاه نمایشگاه</label>
                  <textarea
                    id="reg-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-[#383838] bg-[#18191A] p-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-lg bg-[#FF8C32] text-sm font-bold text-[#18191A] hover:bg-[#ff9c4f] disabled:opacity-60"
                >
                  {submitting ? 'در حال ثبت...' : 'ثبت درخواست عضویت نمایشگاه'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
