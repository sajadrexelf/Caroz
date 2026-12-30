import { useEffect, useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from '../lib/router.tsx';
import type { PublicSettings } from '../types/models.ts';

export function Footer() {
  const [settings, setSettings] = useState<PublicSettings>({
    site_name: 'caroz',
    support_phone: '021-88990044',
    support_email: 'support@caroz.ir',
    office_address: 'تهران، بلوار نلسون ماندلا (جردن)، برج تجارت خودرو، طبقه ۹',
  });

  useEffect(() => {
    fetch('/api/settings/public')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicSettings | null) => {
        if (data) setSettings(data);
      })
      .catch(() => undefined);
  }, []);

  return (
    <footer className="border-t border-[#383838] bg-[#141516] pt-14 pb-8">
      <div className="container-caroz">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link to="/" className="font-brand text-2xl font-extrabold tracking-widest text-white">
              caroz
            </Link>
            <p className="mt-2 text-xs font-medium tracking-wider text-[#FF8C32]">
              THE PROFESSIONAL AUTOMOTIVE MARKETPLACE
            </p>
            <p className="mt-4 text-sm leading-7 text-[#BDBDBD]">
              پلتفرم تخصصی B2B برای نمایشگاه‌داران و فعالان حرفه‌ای بازار خودرو؛ بستر متمرکز انتشار موجودی، کشف خودرو و توسعه ارتباطات تجاری.
            </p>
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="text-sm font-bold text-white">دسترسی سریع</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#BDBDBD]">
              <li>
                <Link to="/" className="transition-colors hover:text-[#FF8C32]">صفحه اصلی</Link>
              </li>
              <li>
                <Link to="/vehicles" className="transition-colors hover:text-[#FF8C32]">جستجوی خودرو</Link>
              </li>
              <li>
                <Link to="/dealerships" className="transition-colors hover:text-[#FF8C32]">شبکه نمایشگاه‌داران</Link>
              </li>
              <li>
                <Link to="/showroom" className="transition-colors hover:text-[#FF8C32]">استودیو سه‌بعدی</Link>
              </li>
            </ul>
          </div>

          {/* Dealership Links */}
          <div>
            <h3 className="text-sm font-bold text-white">ویژه نمایشگاه‌داران</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#BDBDBD]">
              <li>
                <Link to="/auth/register" className="transition-colors hover:text-[#FF8C32]">ثبت‌نام نمایشگاه</Link>
              </li>
              <li>
                <Link to="/auth/login" className="transition-colors hover:text-[#FF8C32]">ورود به پنل نمایشگاه</Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-[#FF8C32]">درباره ما</Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-[#FF8C32]">تماس با ما</Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-sm font-bold text-white">اطلاعات تماس</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#BDBDBD]">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#FF8C32]" strokeWidth={1.75} />
                <span className="tabular-nums" dir="ltr">{settings.support_phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#FF8C32]" strokeWidth={1.75} />
                <span dir="ltr">{settings.support_email}</span>
              </li>
              {settings.office_address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#FF8C32]" strokeWidth={1.75} />
                  <span className="leading-6">{settings.office_address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#383838] pt-6 text-xs text-[#BDBDBD] sm:flex-row">
          <p dir="ltr">© caroz. All rights reserved.</p>
          <p>بازار حرفه‌ای خودرو، برای حرفه‌ای‌های این بازار</p>
        </div>
      </div>
    </footer>
  );
}
