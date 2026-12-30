import { useEffect, useState, type FormEvent } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import type { SearchFacets } from '../types/models.ts';
import { buildVehicleQueryParams, toPersianDigits } from '../utils/format.ts';

interface VehicleSearchPanelProps {
  initialValues?: {
    brand?: string;
    model?: string;
    minYear?: string;
    maxPrice?: string;
    city?: string;
    bodyCondition?: string;
    maxMileage?: string;
  };
  onSubmit: (queryString: string) => void;
  compact?: boolean;
}

export function VehicleSearchPanel({
  initialValues,
  onSubmit,
  compact = false,
}: VehicleSearchPanelProps) {
  const [facets, setFacets] = useState<SearchFacets>({
    brands: [],
    modelsByBrand: {},
    years: [],
    cities: [],
    bodyConditions: [],
  });

  const [brand, setBrand] = useState(initialValues?.brand ?? '');
  const [model, setModel] = useState(initialValues?.model ?? '');
  const [minYear, setMinYear] = useState(initialValues?.minYear ?? '');
  const [maxPrice, setMaxPrice] = useState(initialValues?.maxPrice ?? '');
  const [city, setCity] = useState(initialValues?.city ?? '');
  const [bodyCondition, setBodyCondition] = useState(initialValues?.bodyCondition ?? '');
  const [maxMileage, setMaxMileage] = useState(initialValues?.maxMileage ?? '');

  useEffect(() => {
    fetch('/api/vehicles/facets')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SearchFacets | null) => {
        if (data) setFacets(data);
      })
      .catch(() => undefined);
  }, []);

  const availableModels = brand ? (facets.modelsByBrand[brand] ?? []) : [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const qs = buildVehicleQueryParams({
      brand,
      model,
      minYear,
      maxPrice,
      city,
      bodyCondition,
      maxMileage,
    });
    onSubmit(qs);
  };

  const handleReset = () => {
    setBrand('');
    setModel('');
    setMinYear('');
    setMaxPrice('');
    setCity('');
    setBodyCondition('');
    setMaxMileage('');
    onSubmit('');
  };

  const selectCls =
    'h-11 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white transition-colors focus:border-[#FF8C32] focus:outline-none';

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-[#383838] bg-[#232323] ${compact ? 'p-5' : 'p-6 md:p-8'}`}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-brand" className="mb-1.5 block text-xs font-medium text-[#BDBDBD]">
            برند خودرو
          </label>
          <select
            id="search-brand"
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setModel('');
            }}
            className={selectCls}
          >
            <option value="">همه برندها</option>
            {facets.brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-model" className="mb-1.5 block text-xs font-medium text-[#BDBDBD]">
            مدل خودرو
          </label>
          <select
            id="search-model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            disabled={!brand || availableModels.length === 0}
            className={`${selectCls} disabled:opacity-50`}
          >
            <option value="">همه مدل‌ها</option>
            {availableModels.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-year" className="mb-1.5 block text-xs font-medium text-[#BDBDBD]">
            سال تولید (از سال)
          </label>
          <select
            id="search-year"
            value={minYear}
            onChange={(e) => setMinYear(e.target.value)}
            className={selectCls}
          >
            <option value="">همه سال‌ها</option>
            {facets.years.map((y) => (
              <option key={y} value={String(y)}>
                {toPersianDigits(y)} به بالا
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-city" className="mb-1.5 block text-xs font-medium text-[#BDBDBD]">
            شهر
          </label>
          <select
            id="search-city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={selectCls}
          >
            <option value="">همه شهرها</option>
            {facets.cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-body" className="mb-1.5 block text-xs font-medium text-[#BDBDBD]">
            وضعیت بدنه
          </label>
          <select
            id="search-body"
            value={bodyCondition}
            onChange={(e) => setBodyCondition(e.target.value)}
            className={selectCls}
          >
            <option value="">همه وضعیت‌ها</option>
            {facets.bodyConditions.map((bc) => (
              <option key={bc} value={bc}>
                {bc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-price" className="mb-1.5 block text-xs font-medium text-[#BDBDBD]">
            حداکثر قیمت (تومان)
          </label>
          <input
            id="search-price"
            type="number"
            min="0"
            step="100000000"
            placeholder="مثلاً 15000000000"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className={`${selectCls} tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="search-mileage" className="mb-1.5 block text-xs font-medium text-[#BDBDBD]">
            حداکثر کارکرد (کیلومتر)
          </label>
          <input
            id="search-mileage"
            type="number"
            min="0"
            step="5000"
            placeholder="مثلاً 50000"
            value={maxMileage}
            onChange={(e) => setMaxMileage(e.target.value)}
            className={`${selectCls} tabular-nums`}
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#FF8C32] px-5 text-sm font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f]"
          >
            <Search className="h-4 w-4" strokeWidth={2.2} />
            <span>جستجوی خودرو</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="پاک‌کردن فیلترها"
            aria-label="پاک‌کردن فیلترها"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#383838] bg-[#18191A] text-[#BDBDBD] transition-colors hover:border-[#FF8C32] hover:text-white"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </form>
  );
}
