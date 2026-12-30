export type VehicleCategory = 'SEDAN' | 'SUV' | 'CROSSOVER' | 'SPORTS' | 'HATCHBACK';
export type VehicleStatus = 'ACTIVE' | 'INACTIVE' | 'SOLD' | 'PENDING_REVIEW';
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
export type UserRole = 'ADMIN' | 'DEALERSHIP_OWNER' | 'DEALERSHIP_STAFF';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function formatNumberFa(value: number): string {
  if (!Number.isFinite(value)) return toPersianDigits(0);
  const formatted = Math.round(value).toLocaleString('en-US');
  return toPersianDigits(formatted).replace(/,/g, '٬');
}

export function formatMileage(km: number): string {
  if (km <= 0) return 'صفر کیلومتر';
  return `${formatNumberFa(km)} کیلومتر`;
}

export function formatVehiclePrice(price: number | null | undefined, negotiable: boolean): string {
  if (negotiable || price == null || price <= 0) {
    return 'توافقی';
  }
  const billions = price / 1_000_000_000;
  if (billions >= 1) {
    const rounded = Number.isInteger(billions)
      ? String(billions)
      : billions.toFixed(1).replace(/\.0$/, '');
    return `${toPersianDigits(rounded)} میلیارد تومان`;
  }
  const millions = Math.round(price / 1_000_000);
  return `${formatNumberFa(millions)} میلیون تومان`;
}

export function formatDateFa(isoDate: string | Date): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return 'نامشخص';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return toPersianDigits(date.toISOString().slice(0, 10));
  }
}

export const CATEGORY_LABELS: Record<VehicleCategory, string> = {
  SEDAN: 'سدان',
  SUV: 'شاسی‌بلند',
  CROSSOVER: 'کراس‌اوور',
  SPORTS: 'خودروهای اسپرت',
  HATCHBACK: 'هاچ‌بک',
};

export const STATUS_LABELS: Record<VehicleStatus, string> = {
  ACTIVE: 'فعال',
  INACTIVE: 'غیرفعال',
  SOLD: 'فروخته‌شده',
  PENDING_REVIEW: 'در انتظار بررسی',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  PENDING: 'در انتظار تایید',
  VERIFIED: 'تایید‌شده',
  REJECTED: 'رد‌شده',
  SUSPENDED: 'تعلیق‌شده',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'مدیر سیستم',
  DEALERSHIP_OWNER: 'مالک نمایشگاه',
  DEALERSHIP_STAFF: 'کارشناس نمایشگاه',
};

export const BODY_CONDITIONS = [
  'بدون رنگ',
  'یک لکه رنگ',
  'دو لکه رنگ',
  'دور رنگ',
  'صافکاری بدون رنگ',
  'گلگیر رنگ',
] as const;

export const VEHICLE_COLORS = [
  'مشکی متالیک',
  'سفید صدفی',
  'خاکستری متالیک',
  'نقره‌ای متالیک',
  'نوک‌مدادی متالیک',
  'آبی سرمه‌ای',
  'قرمز متالیک',
  'سبز تیره',
] as const;

export function isSafeMediaUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface SearchQueryInput {
  q?: string;
  brand?: string;
  model?: string;
  category?: string;
  city?: string;
  bodyCondition?: string;
  minYear?: string;
  maxYear?: string;
  minPrice?: string;
  maxPrice?: string;
  maxMileage?: string;
  sort?: string;
  page?: string;
}

export function buildVehicleQueryParams(filters: SearchQueryInput): string {
  const params = new URLSearchParams();
  const entries = Object.entries(filters) as Array<[keyof SearchQueryInput, string | undefined]>;
  for (const [key, value] of entries) {
    if (value && value.trim().length > 0) {
      params.set(key, value.trim());
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function buildPaginationRange(currentPage: number, totalPages: number): number[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safeCurrent = Math.min(Math.max(1, Math.floor(currentPage)), safeTotal);
  const start = Math.max(1, safeCurrent - 2);
  const end = Math.min(safeTotal, start + 4);
  const adjustedStart = Math.max(1, end - 4);
  const pages: number[] = [];
  for (let p = adjustedStart; p <= end; p += 1) {
    pages.push(p);
  }
  return pages;
}
