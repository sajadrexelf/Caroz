import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Box,
  Building2,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { Link } from '../lib/router.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { VehicleItem } from '../types/models.ts';
import {
  CATEGORY_LABELS,
  formatDateFa,
  formatMileage,
  formatVehiclePrice,
  STATUS_LABELS,
  toPersianDigits,
  VERIFICATION_LABELS,
} from '../utils/format.ts';

export function VehicleDetailPage({ vehicleId }: { vehicleId: string }) {
  const [vehicle, setVehicle] = useState<VehicleItem | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderDealership, setSenderDealership] = useState('');
  const [message, setMessage] = useState('');
  const [inquiryStatus, setInquiryStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [inquiryFeedback, setInquiryFeedback] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/vehicles/${vehicleId}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error ?? 'خودرو یافت نشد.');
        }
        return res.json();
      })
      .then((data: VehicleItem) => {
        if (active) {
          setVehicle(data);
          setActiveImage(0);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [vehicleId]);

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!vehicle) return;
    setInquiryStatus('sending');
    setInquiryFeedback('');
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          dealershipId: vehicle.dealershipId,
          senderName,
          senderPhone,
          senderDealership,
          message,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'ارسال درخواست ناموفق بود.');
      setInquiryStatus('sent');
      setInquiryFeedback('درخواست ارتباط تجاری شما با موفقیت برای نمایشگاه ثبت شد.');
      setSenderName('');
      setSenderPhone('');
      setSenderDealership('');
      setMessage('');
    } catch (err) {
      setInquiryStatus('error');
      setInquiryFeedback(err instanceof Error ? err.message : 'خطا در ارسال درخواست');
    }
  };

  if (loading) {
    return (
      <div className="container-caroz py-14">
        <div className="h-[460px] animate-pulse rounded-2xl border border-[#383838] bg-[#262729]" />
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="container-caroz py-20 text-center">
        <p className="text-lg font-bold text-white">{error ?? 'خودرو یافت نشد'}</p>
        <Link
          to="/vehicles"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#FF8C32] px-6 py-2.5 text-sm font-bold text-[#18191A]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>بازگشت به لیست خودروها</span>
        </Link>
      </div>
    );
  }

  const images = vehicle.images ?? [];
  const mainImg = images[activeImage]?.url ?? '';
  const body3D =
    vehicle.category === 'SUV' || vehicle.category === 'CROSSOVER'
      ? 'SUV'
      : vehicle.category === 'SPORTS'
        ? 'SPORTS'
        : 'SEDAN';

  const specs = [
    { label: 'برند', value: vehicle.brand, ltr: true },
    { label: 'مدل', value: vehicle.model, ltr: true },
    { label: 'تیپ', value: vehicle.trim || 'استاندارد', ltr: true },
    { label: 'کلاس بدنه', value: CATEGORY_LABELS[vehicle.category] },
    { label: 'سال تولید', value: toPersianDigits(vehicle.year) },
    { label: 'کارکرد', value: formatMileage(vehicle.mileage) },
    { label: 'رنگ', value: vehicle.color },
    { label: 'وضعیت بدنه', value: vehicle.bodyCondition },
    { label: 'وضعیت آگهی', value: STATUS_LABELS[vehicle.status] },
    { label: 'آخرین به‌روزرسانی', value: formatDateFa(vehicle.updatedAt) },
  ];

  return (
    <div className="container-caroz py-10">
      <Link
        to="/vehicles"
        className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#BDBDBD] transition-colors hover:text-[#FF8C32]"
      >
        <ArrowRight className="h-4 w-4" />
        <span>بازگشت به بازار خودروها</span>
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Gallery & Description */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#383838] bg-[#232323]">
            <SafeImage
              src={mainImg}
              alt={`${vehicle.brand} ${vehicle.model}`}
              fallbackTitle={`${vehicle.brand} ${vehicle.model}`}
              className="aspect-[4/3] w-full object-cover"
              loading="eager"
            />
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`overflow-hidden rounded-lg border-2 transition-colors ${
                    idx === activeImage ? 'border-[#FF8C32]' : 'border-[#383838]'
                  }`}
                >
                  <SafeImage
                    src={img.url}
                    alt={`${vehicle.model} تصویر ${idx + 1}`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Specs Grid */}
          <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
            <h2 className="text-lg font-bold text-white">مشخصات فنی و ظاهری</h2>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
              {specs.map((item) => (
                <div key={item.label} className="border-b border-[#383838] pb-3">
                  <dt className="text-xs text-[#BDBDBD]">{item.label}</dt>
                  <dd
                    className="mt-1 text-sm font-semibold text-white tabular-nums"
                    dir={item.ltr ? 'ltr' : 'rtl'}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {vehicle.description && (
            <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <h2 className="text-lg font-bold text-white">توضیحات نمایشگاه</h2>
              <p className="mt-3 text-sm leading-8 text-[#BDBDBD] whitespace-pre-line">
                {vehicle.description}
              </p>
            </div>
          )}
        </div>

        {/* Right Column: Price + Dealership + Inquiry */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-brand text-2xl font-extrabold text-white" dir="ltr">
                  {vehicle.brand} {vehicle.model}
                </h1>
                {vehicle.trim && (
                  <p className="mt-1 text-sm text-[#BDBDBD]" dir="ltr">
                    {vehicle.trim}
                  </p>
                )}
              </div>
              <span className="text-sm font-semibold text-[#FFD580] tabular-nums">
                مدل {toPersianDigits(vehicle.year)}
              </span>
            </div>

            <div className="mt-6 border-y border-[#383838] py-5">
              <p className="text-xs text-[#BDBDBD]">قیمت پیشنهادی</p>
              <p className="mt-1.5 text-3xl font-extrabold text-[#FF8C32] tabular-nums">
                {formatVehiclePrice(vehicle.price, vehicle.priceNegotiable)}
              </p>
            </div>

            <Link
              to={`/showroom?body=${body3D}`}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-[#383838] bg-[#18191A] px-4 py-3 text-xs font-semibold text-[#FFD580] transition-colors hover:border-[#FF8C32]"
            >
              <Box className="h-4 w-4" />
              <span>مشاهده کلاس {CATEGORY_LABELS[vehicle.category]} در استودیو سه‌بعدی</span>
            </Link>
          </div>

          {/* Dealership Card */}
          <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#383838] bg-[#18191A] text-[#FF8C32]">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <Link
                  to={`/dealerships/${vehicle.dealershipId}`}
                  className="text-base font-bold text-white hover:text-[#FF8C32]"
                >
                  {vehicle.dealershipName}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#BDBDBD]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#FFD580]" />
                    {vehicle.dealershipCity}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {vehicle.dealershipVerificationStatus
                      ? VERIFICATION_LABELS[vehicle.dealershipVerificationStatus]
                      : 'تایید‌شده'}
                  </span>
                </div>
              </div>
            </div>

            {vehicle.dealershipPhone && (
              <div className="mt-5 flex items-center justify-between rounded-lg border border-[#383838] bg-[#18191A] px-4 py-3 text-sm">
                <span className="text-[#BDBDBD]">تلفن نمایشگاه</span>
                <a
                  href={`tel:${vehicle.dealershipPhone}`}
                  className="inline-flex items-center gap-2 font-bold text-white tabular-nums hover:text-[#FF8C32]"
                  dir="ltr"
                >
                  <Phone className="h-4 w-4 text-[#FF8C32]" />
                  <span>{vehicle.dealershipPhone}</span>
                </a>
              </div>
            )}

            {vehicle.dealershipAddress && (
              <p className="mt-3 text-xs leading-6 text-[#BDBDBD]">
                نشانی: {vehicle.dealershipAddress}
              </p>
            )}
          </div>

          {/* B2B Inquiry Form */}
          <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
            <h2 className="text-base font-bold text-white">درخواست معامله و تماس تجاری</h2>
            <p className="mt-1 text-xs text-[#BDBDBD]">
              پیام خود را جهت همکاری مستقیم برای این نمایشگاه ارسال کنید.
            </p>

            {inquiryStatus === 'sent' ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-4 text-xs leading-6 text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{inquiryFeedback}</span>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  placeholder="نام و نام خانوادگی"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="شماره تماس"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white tabular-nums focus:border-[#FF8C32] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="نام نمایشگاه شما (اختیاری)"
                  value={senderDealership}
                  onChange={(e) => setSenderDealership(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="توضیحات یا پیشنهاد همکاری..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-[#383838] bg-[#18191A] p-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                />
                {inquiryStatus === 'error' && (
                  <p className="text-xs text-red-400">{inquiryFeedback}</p>
                )}
                <button
                  type="submit"
                  disabled={inquiryStatus === 'sending'}
                  className="h-11 w-full rounded-lg bg-[#FF8C32] text-sm font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f] disabled:opacity-60"
                >
                  {inquiryStatus === 'sending' ? 'در حال ارسال...' : 'ارسال پیام به نمایشگاه'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
