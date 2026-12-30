import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { VehicleItem } from '../types/models.ts';
import {
  BODY_CONDITIONS,
  CATEGORY_LABELS,
  STATUS_LABELS,
  VEHICLE_COLORS,
  type VehicleCategory,
  type VehicleStatus,
} from '../utils/format.ts';
import { SafeImage } from './SafeImage.tsx';

interface VehicleFormProps {
  initial?: VehicleItem | null;
  onSuccess: (vehicle: VehicleItem) => void;
  onCancel?: () => void;
}

export function VehicleForm({ initial, onSuccess, onCancel }: VehicleFormProps) {
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [model, setModel] = useState(initial?.model ?? '');
  const [trim, setTrim] = useState(initial?.trim ?? '');
  const [category, setCategory] = useState<VehicleCategory>(initial?.category ?? 'SEDAN');
  const [year, setYear] = useState(String(initial?.year ?? 2023));
  const [mileage, setMileage] = useState(String(initial?.mileage ?? 0));
  const [color, setColor] = useState(initial?.color ?? VEHICLE_COLORS[0]);
  const [bodyCondition, setBodyCondition] = useState(initial?.bodyCondition ?? BODY_CONDITIONS[0]);
  const [priceNegotiable, setPriceNegotiable] = useState(initial?.priceNegotiable ?? false);
  const [price, setPrice] = useState(initial?.price ? String(initial.price) : '');
  const [status, setStatus] = useState<VehicleStatus>(initial?.status ?? 'ACTIVE');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [images, setImages] = useState<string[]>(initial?.images?.map((i) => i.url) ?? []);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await authFetch('/api/uploads', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? 'آپلود تصویر ناموفق بود.');
      setImages((prev) => [...prev, data.url!]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در آپلود تصویر');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        brand,
        model,
        trim,
        category,
        year: Number(year),
        mileage: Number(mileage),
        color,
        bodyCondition,
        priceNegotiable,
        price: priceNegotiable ? null : (price ? Number(price) : null),
        status,
        description,
        images,
      };
      const endpoint = initial
        ? `/api/dashboard/vehicles/${initial.id}`
        : '/api/dashboard/vehicles';
      const method = initial ? 'PUT' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as VehicleItem & { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'ذخیره اطلاعات خودرو ناموفق بود.');
      onSuccess(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات خودرو');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none';

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-[#383838] bg-[#262729] p-6">
      <h2 className="text-lg font-bold text-white">
        {initial ? `ویرایش ${initial.brand} ${initial.model}` : 'افزودن خودروی جدید'}
      </h2>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="vf-brand" className="mb-1 block text-xs text-[#BDBDBD]">برند</label>
          <input id="vf-brand" type="text" required value={brand} onChange={(e) => setBrand(e.target.value)} className={inputCls} placeholder="مثلاً Mercedes-Benz" />
        </div>
        <div>
          <label htmlFor="vf-model" className="mb-1 block text-xs text-[#BDBDBD]">مدل</label>
          <input id="vf-model" type="text" required value={model} onChange={(e) => setModel(e.target.value)} className={inputCls} placeholder="مثلاً C200" />
        </div>
        <div>
          <label htmlFor="vf-trim" className="mb-1 block text-xs text-[#BDBDBD]">تیپ</label>
          <input id="vf-trim" type="text" value={trim} onChange={(e) => setTrim(e.target.value)} className={inputCls} placeholder="مثلاً AMG Line" />
        </div>
        <div>
          <label htmlFor="vf-category" className="mb-1 block text-xs text-[#BDBDBD]">کلاس بدنه</label>
          <select id="vf-category" value={category} onChange={(e) => setCategory(e.target.value as VehicleCategory)} className={inputCls}>
            {(Object.keys(CATEGORY_LABELS) as VehicleCategory[]).map((cat) => (
              <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="vf-year" className="mb-1 block text-xs text-[#BDBDBD]">سال تولید</label>
          <input id="vf-year" type="number" required min="1980" max="2027" value={year} onChange={(e) => setYear(e.target.value)} className={`${inputCls} tabular-nums`} />
        </div>
        <div>
          <label htmlFor="vf-mileage" className="mb-1 block text-xs text-[#BDBDBD]">کارکرد (کیلومتر)</label>
          <input id="vf-mileage" type="number" required min="0" value={mileage} onChange={(e) => setMileage(e.target.value)} className={`${inputCls} tabular-nums`} />
        </div>
        <div>
          <label htmlFor="vf-color" className="mb-1 block text-xs text-[#BDBDBD]">رنگ</label>
          <select id="vf-color" value={color} onChange={(e) => setColor(e.target.value)} className={inputCls}>
            {VEHICLE_COLORS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="vf-body" className="mb-1 block text-xs text-[#BDBDBD]">وضعیت بدنه</label>
          <select id="vf-body" value={bodyCondition} onChange={(e) => setBodyCondition(e.target.value)} className={inputCls}>
            {BODY_CONDITIONS.map((bc) => (
              <option key={bc} value={bc}>{bc}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="vf-status" className="mb-1 block text-xs text-[#BDBDBD]">وضعیت آگهی</label>
          <select id="vf-status" value={status} onChange={(e) => setStatus(e.target.value as VehicleStatus)} className={inputCls}>
            {(['ACTIVE', 'INACTIVE', 'SOLD'] as VehicleStatus[]).map((st) => (
              <option key={st} value={st}>{STATUS_LABELS[st]}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Price */}
      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="vf-price" className="mb-1 block text-xs text-[#BDBDBD]">قیمت پیشنهادی (تومان)</label>
          <input
            id="vf-price"
            type="number"
            min="0"
            disabled={priceNegotiable}
            required={!priceNegotiable}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={`${inputCls} tabular-nums disabled:opacity-40`}
            placeholder="مثلاً 12500000000"
          />
        </div>
        <label className="flex h-10 cursor-pointer items-center gap-2 text-sm text-white">
          <input
            type="checkbox"
            checked={priceNegotiable}
            onChange={(e) => setPriceNegotiable(e.target.checked)}
            className="h-4 w-4 accent-[#FF8C32]"
          />
          <span>قیمت توافقی است</span>
        </label>
      </div>

      <div>
        <label htmlFor="vf-desc" className="mb-1 block text-xs text-[#BDBDBD]">توضیحات تکمیلی</label>
        <textarea
          id="vf-desc"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-[#383838] bg-[#18191A] p-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
          placeholder="جزئیات فنی، آپشن‌ها، وضعیت سند و شرایط معامله..."
        />
      </div>

      {/* Image Uploader */}
      <div>
        <p className="mb-2 text-xs text-[#BDBDBD]">تصاویر واقعی خودرو (حداکثر ۵ مگابایت، فرمت JPG/PNG/WEBP)</p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-24 w-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#383838] bg-[#18191A] text-xs text-[#BDBDBD] transition-colors hover:border-[#FF8C32] hover:text-white">
            <Upload className="h-5 w-5 text-[#FF8C32]" />
            <span className="mt-1">{uploading ? 'در حال آپلود...' : 'افزودن تصویر'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>

          {images.map((url, idx) => (
            <div key={`${url}-${idx}`} className="group relative h-24 w-32 overflow-hidden rounded-xl border border-[#383838]">
              <SafeImage src={url} alt={`تصویر ${idx + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label={`حذف تصویر ${idx + 1}`}
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                className="absolute top-1.5 left-1.5 rounded-md bg-black/75 p-1 text-white opacity-90 transition-colors hover:bg-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving || uploading}
          className="h-11 rounded-lg bg-[#FF8C32] px-7 text-sm font-bold text-[#18191A] hover:bg-[#ff9c4f] disabled:opacity-60"
        >
          {saving ? 'در حال ذخیره...' : initial ? 'ذخیره تغییرات' : 'ثبت خودرو در موجودی'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-lg border border-[#383838] px-6 text-sm font-medium text-[#BDBDBD] hover:text-white"
          >
            انصراف
          </button>
        )}
      </div>
    </form>
  );
}
