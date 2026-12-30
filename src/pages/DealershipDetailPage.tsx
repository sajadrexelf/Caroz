import { useEffect, useState } from 'react';
import { ArrowRight, Building2, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Link } from '../lib/router.tsx';
import { VehicleCard } from '../components/VehicleCard.tsx';
import type { DealershipProfile, VehicleItem } from '../types/models.ts';
import { formatNumberFa, VERIFICATION_LABELS } from '../utils/format.ts';

export function DealershipDetailPage({ dealershipId }: { dealershipId: string }) {
  const [dealership, setDealership] = useState<DealershipProfile | null>(null);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/dealerships/${dealershipId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('نمایشگاه مورد نظر یافت نشد.');
        return res.json();
      })
      .then((data: { dealership: DealershipProfile; vehicles: VehicleItem[] }) => {
        if (!active) return;
        setDealership(data.dealership);
        setVehicles(data.vehicles ?? []);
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
  }, [dealershipId]);

  if (loading) {
    return (
      <div className="container-caroz py-14">
        <div className="h-56 animate-pulse rounded-2xl border border-[#383838] bg-[#262729]" />
      </div>
    );
  }

  if (error || !dealership) {
    return (
      <div className="container-caroz py-20 text-center">
        <p className="text-lg font-bold text-white">{error ?? 'نمایشگاه یافت نشد'}</p>
        <Link
          to="/dealerships"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#FF8C32] px-6 py-2.5 text-sm font-bold text-[#18191A]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>بازگشت به لیست نمایشگاه‌ها</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="container-caroz py-12">
      <Link
        to="/dealerships"
        className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-[#BDBDBD] hover:text-[#FF8C32]"
      >
        <ArrowRight className="h-4 w-4" />
        <span>بازگشت به شبکه نمایشگاه‌داران</span>
      </Link>

      <div className="mb-10 rounded-2xl border border-[#383838] bg-[#262729] p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#383838] bg-[#18191A] text-[#FF8C32]">
              <Building2 className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white">{dealership.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#BDBDBD]">
                <span>مدیریت: {dealership.managerName}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#FFD580]" />
                  {dealership.city}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {VERIFICATION_LABELS[dealership.verificationStatus]}
                </span>
              </div>
              {dealership.address && (
                <p className="mt-2 text-xs text-[#BDBDBD]">{dealership.address}</p>
              )}
            </div>
          </div>

          <a
            href={`tel:${dealership.phone}`}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FF8C32] px-5 py-2.5 text-sm font-bold text-[#18191A] tabular-nums"
            dir="ltr"
          >
            <Phone className="h-4 w-4" />
            <span>{dealership.phone}</span>
          </a>
        </div>

        {dealership.description && (
          <p className="mt-6 border-t border-[#383838] pt-5 text-sm leading-8 text-[#BDBDBD]">
            {dealership.description}
          </p>
        )}
      </div>

      <div className="mb-6 flex items-baseline justify-between">
        <h2 className="text-xl font-bold text-white">موجودی فعال این نمایشگاه</h2>
        <span className="text-xs text-[#BDBDBD] tabular-nums">
          {formatNumberFa(vehicles.length)} خودرو
        </span>
      </div>

      {vehicles.length === 0 ? (
        <div className="rounded-xl border border-[#383838] bg-[#232323] p-12 text-center text-sm text-[#BDBDBD]">
          در حال حاضر خودروی فعالی برای این نمایشگاه ثبت نشده است.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} />
          ))}
        </div>
      )}
    </div>
  );
}
