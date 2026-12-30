import { MapPin } from 'lucide-react';
import { Link } from '../lib/router.tsx';
import type { VehicleItem } from '../types/models.ts';
import {
  formatDateFa,
  formatMileage,
  formatVehiclePrice,
  toPersianDigits,
} from '../utils/format.ts';
import { SafeImage } from './SafeImage.tsx';

interface VehicleCardProps {
  vehicle: VehicleItem;
}

export function VehicleCard({ vehicle }: VehicleCardProps) {
  const primaryImg = vehicle.images?.[0]?.url ?? '';
  const priceLabel = formatVehiclePrice(vehicle.price, vehicle.priceNegotiable);

  return (
    <Link
      to={`/vehicles/${vehicle.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#383838] bg-[#262729] transition-all duration-300 hover:-translate-y-1 hover:border-[#FF8C32]/70"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1e1f21]">
        <SafeImage
          src={primaryImg}
          alt={`${vehicle.brand} ${vehicle.model}`}
          fallbackTitle={`${vehicle.brand} ${vehicle.model}`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-brand truncate text-base font-bold text-white" dir="ltr">
            {vehicle.brand} {vehicle.model}
          </h3>
          <span className="shrink-0 text-xs font-medium text-[#BDBDBD] tabular-nums">
            مدل {toPersianDigits(vehicle.year)}
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#BDBDBD]">
          <span className="tabular-nums">کارکرد {formatMileage(vehicle.mileage)}</span>
          <span aria-hidden="true">·</span>
          <span>{vehicle.color}</span>
          <span aria-hidden="true">·</span>
          <span>بدنه {vehicle.bodyCondition}</span>
        </div>

        <div className="mt-5 border-t border-[#383838] pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#BDBDBD]">قیمت</span>
            <span className="text-lg font-extrabold text-[#FF8C32] tabular-nums">
              {priceLabel}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#BDBDBD]">
            <div className="flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FFD580]" strokeWidth={1.75} />
              <span className="truncate">
                {vehicle.dealershipName}
                {vehicle.dealershipCity ? ` · ${vehicle.dealershipCity}` : ''}
              </span>
            </div>
            <span className="shrink-0 text-[11px] opacity-80 tabular-nums">
              {formatDateFa(vehicle.updatedAt)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
