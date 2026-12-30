import { Building2, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from '../lib/router.tsx';
import type { DealershipProfile } from '../types/models.ts';
import { formatNumberFa, VERIFICATION_LABELS } from '../utils/format.ts';
import { SafeImage } from './SafeImage.tsx';

interface DealershipCardProps {
  dealership: DealershipProfile;
}

export function DealershipCard({ dealership }: DealershipCardProps) {
  const isVerified = dealership.verificationStatus === 'VERIFIED';

  return (
    <Link
      to={`/dealerships/${dealership.id}`}
      className="group flex flex-col rounded-xl border border-[#383838] bg-[#262729] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#FF8C32]/70"
    >
      <div className="flex items-start gap-4">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#383838] bg-[#1e1f21]">
          {dealership.logoUrl ? (
            <SafeImage
              src={dealership.logoUrl}
              alt={dealership.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#FF8C32]">
              <Building2 className="h-6 w-6" strokeWidth={1.75} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-white transition-colors group-hover:text-[#FF8C32]">
            {dealership.name}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#BDBDBD]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FFD580]" strokeWidth={1.75} />
            <span>{dealership.city}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 ${isVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isVerified && <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />}
              {VERIFICATION_LABELS[dealership.verificationStatus]}
            </span>
          </div>
        </div>
      </div>

      {dealership.address && (
        <p className="mt-4 line-clamp-2 text-xs leading-6 text-[#BDBDBD]">
          {dealership.address}
        </p>
      )}

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between border-t border-[#383838] pt-4 text-xs">
          <span className="text-[#BDBDBD]">موجودی فعال</span>
          <span className="font-bold text-white tabular-nums">
            {formatNumberFa(dealership.activeVehicleCount ?? 0)} خودرو
          </span>
        </div>
      </div>
    </Link>
  );
}
