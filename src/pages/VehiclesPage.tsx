import { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useRouter } from '../lib/router.tsx';
import { VehicleSearchPanel } from '../components/VehicleSearchPanel.tsx';
import { VehicleCard } from '../components/VehicleCard.tsx';
import type { VehicleItem } from '../types/models.ts';
import {
  buildPaginationRange,
  CATEGORY_LABELS,
  formatNumberFa,
  toPersianDigits,
  type VehicleCategory,
} from '../utils/format.ts';

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function VehiclesPage() {
  const { search, navigate } = useRouter();
  const [items, setItems] = useState<VehicleItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const params = new URLSearchParams(search);
  const currentCategory = (params.get('category') ?? '') as VehicleCategory | '';
  const currentSort = params.get('sort') ?? 'newest';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const qs = search || '?page=1';
    fetch(`/api/vehicles${qs}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('دریافت لیست خودروها ناموفق بود.');
        return res.json();
      })
      .then((data: { items: VehicleItem[]; pagination: PaginationMeta }) => {
        if (!active) return;
        setItems(data.items ?? []);
        setPagination(
          data.pagination ?? { total: 0, page: 1, limit: 12, totalPages: 1 },
        );
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'خطای سرور');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    navigate(`/vehicles?${next.toString()}`);
  };

  const pages = buildPaginationRange(pagination.page, pagination.totalPages);

  return (
    <div className="container-caroz py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">بازار خودروها</h1>
          <p className="mt-2 text-sm text-[#BDBDBD]">
            موجودی فعال و تایید‌شده نمایشگاه‌داران عضو شبکه caroz
          </p>
        </div>
        <p className="text-sm text-[#BDBDBD] tabular-nums">
          {formatNumberFa(pagination.total)} خودرو یافت شد
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParam('category', '')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            !currentCategory
              ? 'bg-[#FF8C32] text-[#18191A]'
              : 'border border-[#383838] bg-[#262729] text-[#BDBDBD] hover:text-white'
          }`}
        >
          همه کلاس‌ها
        </button>
        {(Object.keys(CATEGORY_LABELS) as VehicleCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => updateParam('category', cat)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              currentCategory === cat
                ? 'bg-[#FF8C32] text-[#18191A]'
                : 'border border-[#383838] bg-[#262729] text-[#BDBDBD] hover:text-white'
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <VehicleSearchPanel
        compact
        initialValues={{
          brand: params.get('brand') ?? '',
          model: params.get('model') ?? '',
          minYear: params.get('minYear') ?? '',
          maxPrice: params.get('maxPrice') ?? '',
          city: params.get('city') ?? '',
          bodyCondition: params.get('bodyCondition') ?? '',
          maxMileage: params.get('maxMileage') ?? '',
        }}
        onSubmit={(qs) => {
          const next = new URLSearchParams(qs);
          if (currentCategory) next.set('category', currentCategory);
          if (currentSort !== 'newest') next.set('sort', currentSort);
          const s = next.toString();
          navigate(s ? `/vehicles?${s}` : '/vehicles');
        }}
      />

      {/* Sort Row */}
      <div className="my-6 flex items-center justify-between gap-4 border-b border-[#383838] pb-4">
        <div className="flex items-center gap-2 text-xs text-[#BDBDBD]">
          <SlidersHorizontal className="h-4 w-4 text-[#FF8C32]" />
          <span>مرتب‌سازی نتایج</span>
        </div>
        <select
          aria-label="مرتب‌سازی خودروها"
          value={currentSort}
          onChange={(e) => updateParam('sort', e.target.value)}
          className="h-9 rounded-lg border border-[#383838] bg-[#262729] px-3 text-xs text-white focus:border-[#FF8C32] focus:outline-none"
        >
          <option value="newest">جدیدترین به‌روزرسانی</option>
          <option value="price_asc">ارزان‌ترین</option>
          <option value="price_desc">گران‌ترین</option>
          <option value="year_desc">جدیدترین سال ساخت</option>
          <option value="mileage_asc">کمترین کارکرد</option>
        </select>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-[390px] animate-pulse rounded-xl border border-[#383838] bg-[#262729]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-[#383838] bg-[#232323] p-14 text-center">
          <p className="text-base font-bold text-white">خودرویی با این فیلترها یافت نشد</p>
          <p className="mt-2 text-sm text-[#BDBDBD]">
            محدوده جستجو را گسترده‌تر کنید یا فیلترها را پاک نمایید.
          </p>
          <button
            type="button"
            onClick={() => navigate('/vehicles')}
            className="mt-6 rounded-lg bg-[#FF8C32] px-6 py-2.5 text-sm font-bold text-[#18191A]"
          >
            نمایش همه خودروها
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {pages.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateParam('page', String(p))}
                  className={`h-10 min-w-10 rounded-lg px-3 text-sm font-semibold tabular-nums transition-colors ${
                    p === pagination.page
                      ? 'bg-[#FF8C32] text-[#18191A]'
                      : 'border border-[#383838] bg-[#262729] text-[#BDBDBD] hover:text-white'
                  }`}
                >
                  {toPersianDigits(p)}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
