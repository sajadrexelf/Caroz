import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft,
  Box,
  Building2,
  CheckCircle2,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { Link, useRouter } from '../lib/router.tsx';
import { VehicleSearchPanel } from '../components/VehicleSearchPanel.tsx';
import { VehicleCard } from '../components/VehicleCard.tsx';
import { DealershipCard } from '../components/DealershipCard.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { DealershipProfile, PublicStats, VehicleItem } from '../types/models.ts';
import {
  CATEGORY_LABELS,
  formatNumberFa,
  type VehicleCategory,
} from '../utils/format.ts';

const BRAND_ASSETS = {
  hero: '/assets/aistudio/__b5a5e6f9.png',
  featuredBanner: '/assets/aistudio/__6081eb54.png',
  networkShowroom: '/assets/aistudio/__76add799.png',
  categoriesLineup: '/assets/aistudio/__dea65984.png',
  consultant: '/assets/aistudio/__7dd02162.png',
  registrationBanner: '/assets/aistudio/__5d493ef0.png',
  detailMacro: '/assets/aistudio/__849a2f9b.png',
  exteriorGallery: '/assets/aistudio/__cb38f092.png',
  ambientGif: '/assets/aistudio/Gemini_Generated_Gif_e5e63cb651017433_e172d501.gif',
};

const PLATFORM_FEATURES = [
  'دسترسی به موجودی سایر نمایشگاه‌ها',
  'جستجوی تخصصی خودرو بر اساس مشخصات واقعی',
  'معرفی موجودی نمایشگاه با تصاویر اصلی',
  'مدیریت متمرکز اطلاعات و قیمت خودروها',
  'توسعه ارتباطات تجاری میان فعالان بازار',
];

const CATEGORY_ORDER: VehicleCategory[] = [
  'SEDAN',
  'SUV',
  'CROSSOVER',
  'SPORTS',
  'HATCHBACK',
];

export function HomePage() {
  const { navigate } = useRouter();
  const heroRef = useRef<HTMLDivElement>(null);

  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [dealerships, setDealerships] = useState<DealershipProfile[]>([]);
  const [stats, setStats] = useState<PublicStats>({
    activeVehicles: 0,
    verifiedDealerships: 0,
    categories: { SEDAN: 0, SUV: 0, CROSSOVER: 0, SPORTS: 0, HATCHBACK: 0 },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!heroRef.current || prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-anim-title', {
        opacity: 0,
        y: 22,
        scale: 0.97,
        duration: 0.8,
        ease: 'power3.out',
      });
      gsap.from('.hero-anim-stagger', {
        opacity: 0,
        y: 18,
        duration: 0.75,
        stagger: 0.1,
        delay: 0.12,
        ease: 'power3.out',
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/vehicles?limit=6&sort=newest').then((r) => (r.ok ? r.json() : { items: [] })),
      fetch('/api/dealerships').then((r) => (r.ok ? r.json() : { items: [] })),
      fetch('/api/stats/public').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([vRes, dRes, sRes]) => {
        if (!active) return;
        setVehicles(vRes.items ?? []);
        setDealerships((dRes.items ?? []).slice(0, 3));
        if (sRes) setStats(sRes);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#18191A]">
      {/* Section 1: Hero Section */}
      <section
        ref={heroRef}
        className="relative flex min-h-[600px] w-full items-center overflow-hidden bg-[#111213] lg:min-h-[700px]"
      >
        <img
          src={BRAND_ASSETS.hero}
          alt="نمایشگاه حرفه‌ای خودرو caroz"
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-l from-[#18191A]/95 via-[#18191A]/65 to-[#18191A]/15"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#18191A] via-transparent to-[#18191A]/35"
          aria-hidden="true"
        />

        <div className="container-caroz relative z-10 py-20">
          <div className="max-w-2xl text-right">
            <h1 className="hero-anim-title font-brand text-right text-5xl font-extrabold tracking-widest text-white sm:text-6xl lg:text-7xl">
              <span dir="ltr" className="inline-block">caroz</span>
            </h1>
            <p className="hero-anim-stagger mt-3 text-right font-brand text-xs font-semibold tracking-[0.2em] text-[#FF8C32] sm:text-sm">
              <span dir="ltr" className="inline-block">THE PROFESSIONAL AUTOMOTIVE MARKETPLACE</span>
            </p>
            <h2 className="hero-anim-stagger mt-6 text-2xl font-extrabold leading-snug text-white sm:text-4xl lg:text-[42px]" style={{ textWrap: 'balance' }}>
              بازار حرفه‌ای خودرو، برای حرفه‌ای‌های این بازار
            </h2>
            <p className="hero-anim-stagger mt-5 max-w-xl text-base leading-8 text-[#BDBDBD]">
              موجودی نمایشگاه‌ها را ببینید، خودروهای موردنیازتان را پیدا کنید و ارتباطات تجاری خود را گسترش دهید.
            </p>

            <div className="hero-anim-stagger mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/vehicles"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FF8C32] px-7 py-3.5 text-sm font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f]"
              >
                <span>مشاهده خودروها</span>
                <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
              </Link>
              <Link
                to="/auth/register"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-[#18191A]/60 px-7 py-3.5 text-sm font-bold text-white transition-colors hover:border-[#FF8C32] hover:text-[#FFD580]"
              >
                <span>عضویت نمایشگاه‌داران</span>
              </Link>
              <Link
                to="/showroom"
                className="inline-flex items-center gap-2 px-2 py-3 text-sm font-medium text-[#FFD580] transition-colors hover:text-white"
              >
                <Box className="h-4 w-4" strokeWidth={1.8} />
                <span>بازدید از استودیو سه‌بعدی</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Vehicle Search Section */}
      <section className="relative z-20 -mt-12 pb-16">
        <div className="container-caroz">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                خودروی موردنظرت را پیدا کن
              </h2>
              <p className="mt-1.5 text-sm text-[#BDBDBD]">
                جستجوی تخصصی میان موجودی نمایشگاه‌داران عضو
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#BDBDBD] tabular-nums">
              <span>{formatNumberFa(stats.activeVehicles)} خودرو فعال</span>
              <span aria-hidden="true">·</span>
              <span>{formatNumberFa(stats.verifiedDealerships)} نمایشگاه تایید‌شده</span>
            </div>
          </div>

          <VehicleSearchPanel onSubmit={(qs) => navigate(`/vehicles${qs}`)} />
        </div>
      </section>

      {/* Section 4: Featured Vehicle Inventory */}
      <section className="py-16 md:py-20">
        <div className="container-caroz">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                خودروهای موجود در بازار
              </h2>
              <p className="mt-2 text-sm text-[#BDBDBD]">
                آخرین موجودی ثبت‌شده توسط نمایشگاه‌داران عضو
              </p>
            </div>
            <Link
              to="/vehicles"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#FF8C32] transition-colors hover:text-[#FFD580]"
            >
              <span>مشاهده همه خودروها</span>
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>

          {/* Real Database Inventory Grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-[390px] animate-pulse rounded-xl border border-[#383838] bg-[#262729]"
                />
              ))}
            </div>
          ) : vehicles.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[#383838] bg-[#232323] p-12 text-center">
              <p className="text-base font-semibold text-white">هنوز خودرویی در بازار ثبت نشده است</p>
              <p className="mt-2 text-sm text-[#BDBDBD]">
                پس از تایید نمایشگاه می‌توانید موجودی واقعی خود را منتشر کنید.
              </p>
            </div>
          )}

          {/* Promotional Feature Banners (Brand Assets 2 & 7 — NOT inventory listings) */}
          <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="relative overflow-hidden rounded-2xl border border-[#383838] lg:col-span-8">
              <SafeImage
                src={BRAND_ASSETS.featuredBanner}
                alt="نمایش ویژه استانداردهای بازار خودرو caroz"
                className="h-full min-h-[260px] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-[#18191A]/90 via-[#18191A]/45 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-center p-8 md:max-w-lg">
                <p className="font-brand text-xs font-semibold tracking-widest text-[#FF8C32]" dir="ltr">
                  B2B STANDARD
                </p>
                <h3 className="mt-2 text-2xl font-extrabold text-white">
                  معاملات شفاف میان نمایشگاه‌داران حرفه‌ای
                </h3>
                <p className="mt-2 text-sm leading-7 text-[#BDBDBD]">
                  تمام آگهی‌ها با تصاویر واقعی نمایشگاه، وضعیت دقیق بدنه و مشخصات فنی ثبت و مستقیماً توسط مالک نمایشگاه به‌روزرسانی می‌شوند.
                </p>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[#383838] lg:col-span-4">
              <SafeImage
                src={BRAND_ASSETS.detailMacro}
                alt="جزئیات مهندسی خودرو"
                className="h-full min-h-[260px] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18191A]/90 via-[#18191A]/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-sm font-bold text-white">بررسی دقیق کلاس بدنه در استودیو سه‌بعدی</p>
                <Link
                  to="/showroom"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF8C32] hover:text-[#FFD580]"
                >
                  <span>ورود به نمایشگر ۳۶۰ درجه</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Vehicle Categories and Discovery */}
      <section className="border-y border-[#383838]/70 bg-[#232323]/60 py-16 md:py-20">
        <div className="container-caroz">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                دسته‌بندی خودروها
              </h2>
              <p className="mt-2 text-sm text-[#BDBDBD]">
                کشف سریع موجودی بر اساس کلاس بدنه در پایگاه داده
              </p>
            </div>
          </div>

          <div className="relative mb-8 overflow-hidden rounded-2xl border border-[#383838]">
            <SafeImage
              src={BRAND_ASSETS.categoriesLineup}
              alt="مجموعه دسته‌بندی خودروهای سدان، شاسی‌بلند و اسپرت"
              className="aspect-[21/9] w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#18191A]/85 via-transparent to-transparent" />
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {CATEGORY_ORDER.map((cat) => (
              <Link
                key={cat}
                to={`/vehicles?category=${cat}`}
                className="group flex flex-col justify-between rounded-xl border border-[#383838] bg-[#262729] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF8C32]"
              >
                <span className="text-base font-bold text-white transition-colors group-hover:text-[#FF8C32]">
                  {CATEGORY_LABELS[cat]}
                </span>
                <div className="mt-4 flex items-center justify-between text-xs text-[#BDBDBD] tabular-nums">
                  <span>{formatNumberFa(stats.categories[cat] ?? 0)} خودرو</span>
                  <ArrowLeft className="h-3.5 w-3.5 text-[#FF8C32]" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Dealership Network */}
      <section className="py-16 md:py-20">
        <div className="container-caroz">
          <div className="mb-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                شبکه نمایشگاه‌داران
              </h2>
              <p className="mt-3 text-sm leading-8 text-[#BDBDBD]">
                ارتباط با فعالان بازار خودرو و دسترسی مستقیم به موجودی تایید‌شده نمایشگاه‌های عضو در سراسر کشور.
              </p>
              <Link
                to="/dealerships"
                className="mt-6 inline-flex items-center gap-2 rounded-lg border border-[#FF8C32] px-6 py-3 text-sm font-bold text-[#FF8C32] transition-colors hover:bg-[#FF8C32] hover:text-[#18191A]"
              >
                <span>مشاهده نمایشگاه‌ها</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#383838] lg:col-span-7">
              <SafeImage
                src={BRAND_ASSETS.networkShowroom}
                alt="نمایشگاه مدرن خودروهای عضو شبکه caroz"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          </div>

          {dealerships.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {dealerships.map((d) => (
                <DealershipCard key={d.id} dealership={d} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 7: Professional Dealership Experience */}
      <section className="border-t border-[#383838]/70 bg-[#232323]/50 py-16 md:py-24">
        <div className="container-caroz">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-[#383838] lg:col-span-6">
              <SafeImage
                src={BRAND_ASSETS.consultant}
                alt="مشاور حرفه‌ای نمایشگاه خودرو"
                className="aspect-[16/10] w-full object-cover object-top"
              />
            </div>

            <div className="lg:col-span-6">
              <h2 className="text-2xl font-extrabold leading-snug text-white sm:text-3xl" style={{ textWrap: 'balance' }}>
                یک شبکه حرفه‌ای برای فعالان بازار خودرو
              </h2>
              <p className="mt-3 text-sm leading-8 text-[#BDBDBD]">
                تمام موجودی و ارتباطات معاملاتی خود را در یک محیط تخصصی و امن مدیریت کنید.
              </p>

              <ul className="mt-7 space-y-4">
                {PLATFORM_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-center gap-3 text-sm font-medium text-white">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#FF8C32]" strokeWidth={1.8} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-9 grid grid-cols-3 gap-4 border-t border-[#383838] pt-6">
                <div>
                  <Search className="h-5 w-5 text-[#FFD580]" strokeWidth={1.75} />
                  <p className="mt-2 text-xs font-semibold text-white">فیلتر دقیق بازار</p>
                </div>
                <div>
                  <ShieldCheck className="h-5 w-5 text-[#FFD580]" strokeWidth={1.75} />
                  <p className="mt-2 text-xs font-semibold text-white">احراز هویت نمایشگاه</p>
                </div>
                <div>
                  <TrendingUp className="h-5 w-5 text-[#FFD580]" strokeWidth={1.75} />
                  <p className="mt-2 text-xs font-semibold text-white">گردش سریع معاملات</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 8: Dealership Registration Banner */}
      <section className="py-16 md:py-20">
        <div className="container-caroz">
          <div className="relative overflow-hidden rounded-2xl border border-[#383838]">
            <SafeImage
              src={BRAND_ASSETS.registrationBanner}
              alt="نمایشگاه خودرو ویژه ثبت‌نام همکاران"
              className="min-h-[340px] w-full object-cover object-right md:min-h-[380px]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#18191A]/95 via-[#18191A]/75 to-transparent" />
            <div className="absolute inset-0 flex items-center justify-end p-8 md:p-14" dir="rtl">
              <div className="max-w-lg text-right">
                <h2 className="text-2xl font-extrabold leading-snug text-white sm:text-4xl">
                  نمایشگاه خود را به شبکه ما متصل کنید
                </h2>
                <p className="mt-4 text-sm leading-8 text-[#BDBDBD]">
                  موجودی خودروهای خود را معرفی کنید و به شبکه حرفه‌ای نمایشگاه‌داران بپیوندید.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    to="/auth/register"
                    className="rounded-lg bg-[#FF8C32] px-6 py-3 text-sm font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f]"
                  >
                    ثبت‌نام نمایشگاه
                  </Link>
                  <Link
                    to="/auth/login"
                    className="rounded-lg border border-white/30 bg-[#18191A]/70 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-[#FF8C32]"
                  >
                    ورود به پنل نمایشگاه
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: Dealership Exterior Gallery */}
      <section className="pb-20">
        <div className="container-caroz">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                فضای نمایشگاه‌های مدرن
              </h2>
              <p className="mt-2 text-sm text-[#BDBDBD]">
                معماری و استاندارد حرفه‌ای همکاران عضو شبکه caroz
              </p>
            </div>
            <Building2 className="h-6 w-6 text-[#FF8C32]" strokeWidth={1.6} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-[#383838] lg:col-span-8">
              <img
                src={BRAND_ASSETS.exteriorGallery}
                alt="نمای بیرونی نمایشگاه مدرن خودرو"
                loading="lazy"
                className="aspect-[16/9] h-full w-full object-cover"
              />
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#383838] bg-[#141516] lg:col-span-4">
              <img
                src={BRAND_ASSETS.ambientGif}
                alt="نورپردازی سینمایی گالری خودرو"
                loading="lazy"
                className="h-full min-h-[240px] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
