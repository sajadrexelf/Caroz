import { useEffect, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { DealershipCard } from '../components/DealershipCard.tsx';
import type { DealershipProfile } from '../types/models.ts';
import { formatNumberFa } from '../utils/format.ts';

export function DealershipsPage() {
  const [dealerships, setDealerships] = useState<DealershipProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');

  const fetchList = (queryText: string, cityText: string) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
    if (cityText.trim()) params.set('city', cityText.trim());
    const qs = params.toString();
    fetch(`/api/dealerships${qs ? `?${qs}` : ''}`)
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items: DealershipProfile[] }) => {
        setDealerships(data.items ?? []);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchList('', '');
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchList(q, city);
  };

  return (
    <div className="container-caroz py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">شبکه نمایشگاه‌داران</h1>
          <p className="mt-2 text-sm text-[#BDBDBD]">
            نمایشگاه‌های تایید‌شده عضو بازار حرفه‌ای caroz
          </p>
        </div>
        <span className="text-sm text-[#BDBDBD] tabular-nums">
          {formatNumberFa(dealerships.length)} نمایشگاه فعال
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-8 flex flex-wrap items-center gap-3 rounded-2xl border border-[#383838] bg-[#232323] p-5"
      >
        <input
          type="text"
          placeholder="جستجوی نام نمایشگاه یا محدوده..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-11 min-w-[220px] flex-1 rounded-lg border border-[#383838] bg-[#18191A] px-4 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
        />
        <input
          type="text"
          placeholder="شهر (مثلاً تهران)"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="h-11 w-full rounded-lg border border-[#383838] bg-[#18191A] px-4 text-sm text-white focus:border-[#FF8C32] focus:outline-none sm:w-52"
        />
        <button
          type="submit"
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#FF8C32] px-6 text-sm font-bold text-[#18191A] transition-colors hover:bg-[#ff9c4f]"
        >
          <Search className="h-4 w-4" />
          <span>جستجو</span>
        </button>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl border border-[#383838] bg-[#262729]" />
          ))}
        </div>
      ) : dealerships.length === 0 ? (
        <div className="rounded-xl border border-[#383838] bg-[#232323] p-12 text-center">
          <p className="text-base font-bold text-white">نمایشگاهی با این مشخصات یافت نشد</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {dealerships.map((d) => (
            <DealershipCard key={d.id} dealership={d} />
          ))}
        </div>
      )}
    </div>
  );
}
