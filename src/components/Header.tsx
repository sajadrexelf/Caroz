import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router.tsx';
import { useAuth } from '../context/AuthContext.tsx';

const NAV_LINKS = [
  { label: 'صفحه اصلی', to: '/' },
  { label: 'خودروها', to: '/vehicles' },
  { label: 'نمایشگاه‌داران', to: '/dealerships' },
  { label: 'استودیو ۳ بعدی', to: '/showroom' },
  { label: 'درباره ما', to: '/about' },
  { label: 'تماس با ما', to: '/contact' },
];

export function Header() {
  const { pathname } = useRouter();
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (to: string) => {
    if (to === '/') return pathname === '/';
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#383838]/80 bg-[#18191A]/90 backdrop-blur-md">
      <div className="container-caroz flex h-16 items-center justify-between gap-6">
        {/* Brand Wordmark */}
        <Link
          to="/"
          className="font-brand flex items-center gap-2 whitespace-nowrap shrink-0 text-xl font-extrabold tracking-widest text-white transition-colors hover:text-[#FF8C32]"
        >
          <span>caroz</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="منوی اصلی">
          {NAV_LINKS.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-white' : 'text-[#BDBDBD] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#FF8C32]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Account Actions */}
        <div className="hidden items-center gap-3 shrink-0 lg:flex">
          {user ? (
            <>
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    isActive('/admin')
                      ? 'bg-[#FFD580] text-[#18191A]'
                      : 'border border-[#383838] text-[#FFD580] hover:border-[#FFD580]'
                  }`}
                >
                  پنل مدیریت
                </Link>
              )}
              <Link
                to="/dashboard"
                className="whitespace-nowrap shrink-0 rounded-lg bg-[#FF8C32] px-4 py-2 text-xs font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f]"
              >
                پنل نمایشگاه
              </Link>
              <button
                type="button"
                onClick={() => signOut()}
                className="whitespace-nowrap shrink-0 px-2 py-2 text-xs font-medium text-[#BDBDBD] transition-colors hover:text-white"
              >
                خروج
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth/login"
                className="whitespace-nowrap shrink-0 px-3 py-2 text-xs font-semibold text-[#BDBDBD] transition-colors hover:text-white"
              >
                ورود به حساب
              </Link>
              <Link
                to="/auth/register"
                className="whitespace-nowrap shrink-0 rounded-lg bg-[#FF8C32] px-4 py-2 text-xs font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f]"
              >
                ثبت‌نام نمایشگاه‌دار
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'بستن منو' : 'باز کردن منو'}
          className="rounded-lg border border-[#383838] p-2 text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#383838] bg-[#18191A] lg:hidden">
          <nav className="container-caroz flex flex-col gap-1 py-4" aria-label="منوی موبایل">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive(item.to)
                    ? 'bg-[#262729] text-[#FF8C32]'
                    : 'text-[#BDBDBD] hover:bg-[#232323] hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-[#383838] pt-3">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-[#FF8C32] px-4 py-2.5 text-center text-sm font-bold text-[#18191A]"
                  >
                    پنل نمایشگاه
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg border border-[#FFD580]/60 px-4 py-2.5 text-center text-sm font-semibold text-[#FFD580]"
                    >
                      پنل مدیریت
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      signOut();
                    }}
                    className="rounded-lg border border-[#383838] px-4 py-2.5 text-sm font-medium text-[#BDBDBD]"
                  >
                    خروج از حساب
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/auth/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-[#383838] px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    ورود به حساب
                  </Link>
                  <Link
                    to="/auth/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-[#FF8C32] px-4 py-2.5 text-center text-sm font-bold text-[#18191A]"
                  >
                    ثبت‌نام نمایشگاه‌دار
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
