import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Car,
  CheckCircle2,
  Edit,
  LayoutDashboard,
  LogOut,
  PauseCircle,
  Plus,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { Link, useRouter } from '../lib/router.tsx';
import { VehicleForm } from '../components/VehicleForm.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { DealershipProfile, VehicleItem } from '../types/models.ts';
import {
  formatMileage,
  formatNumberFa,
  formatVehiclePrice,
  ROLE_LABELS,
  STATUS_LABELS,
  toPersianDigits,
  VERIFICATION_LABELS,
  type VehicleStatus,
} from '../utils/format.ts';

type DashTab = 'overview' | 'inventory' | 'add' | 'active' | 'inactive' | 'profile' | 'account';

interface DashboardStats {
  total: number;
  active: number;
  inactive: number;
  sold: number;
  pendingReview: number;
}

export function DashboardPage() {
  const { user, dealership, loading, signOut, setDealership } = useAuth();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<DashTab>('overview');
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    active: 0,
    inactive: 0,
    sold: 0,
    pendingReview: 0,
  });
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [editing, setEditing] = useState<VehicleItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Dealership profile form
  const [dName, setDName] = useState('');
  const [dManager, setDManager] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dCity, setDCity] = useState('');
  const [dAddress, setDAddress] = useState('');
  const [dLogo, setDLogo] = useState('');
  const [dDesc, setDDesc] = useState('');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth/login', { replace: true });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (dealership) {
      setDName(dealership.name);
      setDManager(dealership.managerName);
      setDPhone(dealership.phone);
      setDCity(dealership.city);
      setDAddress(dealership.address);
      setDLogo(dealership.logoUrl);
      setDDesc(dealership.description);
    }
  }, [dealership]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setBusy(true);
    try {
      const [ovRes, vRes] = await Promise.all([
        authFetch('/api/dashboard/overview'),
        authFetch('/api/dashboard/vehicles'),
      ]);
      if (ovRes.ok) {
        const ovData = (await ovRes.json()) as {
          dealership: DealershipProfile | null;
          stats: DashboardStats;
        };
        if (ovData.dealership) setDealership(ovData.dealership);
        setStats(ovData.stats);
      }
      if (vRes.ok) {
        const vData = (await vRes.json()) as { items: VehicleItem[] };
        setVehicles(vData.items ?? []);
      }
    } catch {
      setFeedback({ type: 'err', text: 'خطا در دریافت اطلاعات داشبورد' });
    } finally {
      setBusy(false);
    }
  }, [user, setDealership]);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  const handleStatusChange = async (id: number, status: VehicleStatus) => {
    setFeedback(null);
    try {
      const res = await authFetch(`/api/dashboard/vehicles/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('تغییر وضعیت ناموفق بود.');
      await loadData();
      setFeedback({ type: 'ok', text: 'وضعیت خودرو با موفقیت به‌روزرسانی شد.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'خطا' });
    }
  };

  const handleDelete = async (id: number) => {
    setFeedback(null);
    try {
      const res = await authFetch(`/api/dashboard/vehicles/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('حذف آگهی ناموفق بود.');
      await loadData();
      setFeedback({ type: 'ok', text: 'آگهی خودرو حذف شد.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'خطا' });
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await authFetch('/api/me/dealership', {
        method: 'POST',
        body: JSON.stringify({
          name: dName,
          managerName: dManager,
          phone: dPhone,
          city: dCity,
          address: dAddress,
          logoUrl: dLogo,
          description: dDesc,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        dealership?: DealershipProfile;
        error?: string;
      };
      if (!res.ok || !data.dealership) {
        throw new Error(data.error ?? 'ذخیره پروفایل ناموفق بود.');
      }
      setDealership(data.dealership);
      setFeedback({ type: 'ok', text: 'اطلاعات نمایشگاه با موفقیت ذخیره شد.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'خطا' });
    }
  };

  if (loading || !user) {
    return (
      <div className="container-caroz py-20 text-center text-sm text-[#BDBDBD]">
        در حال بارگذاری داشبورد...
      </div>
    );
  }

  const filteredVehicles =
    tab === 'active'
      ? vehicles.filter((v) => v.status === 'ACTIVE')
      : tab === 'inactive'
        ? vehicles.filter((v) => v.status === 'INACTIVE' || v.status === 'SOLD')
        : vehicles;

  const sidebarItems: Array<{ id: DashTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'نمای کلی', icon: LayoutDashboard },
    { id: 'inventory', label: 'مدیریت موجودی خودرو', icon: Car },
    { id: 'add', label: 'افزودن خودرو', icon: Plus },
    { id: 'active', label: 'خودروهای فعال', icon: CheckCircle2 },
    { id: 'inactive', label: 'خودروهای غیرفعال', icon: PauseCircle },
    { id: 'profile', label: 'پروفایل نمایشگاه', icon: Building2 },
    { id: 'account', label: 'اطلاعات حساب', icon: UserIcon },
  ];

  const inputCls =
    'h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none';

  return (
    <div className="container-caroz py-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="rounded-2xl border border-[#383838] bg-[#232323] p-4 lg:col-span-3 lg:self-start">
          <div className="mb-4 border-b border-[#383838] px-2 pb-4">
            <p className="text-sm font-bold text-white">{dealership?.name ?? 'پنل نمایشگاه‌دار'}</p>
            <p className="mt-1 text-xs text-[#BDBDBD]">
              {dealership ? VERIFICATION_LABELS[dealership.verificationStatus] : 'پروفایل نمایشگاه ثبت نشده'}
            </p>
          </div>

          <nav className="space-y-1" aria-label="منوی داشبورد نمایشگاه">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setFeedback(null);
                    setTab(item.id);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#FF8C32] text-[#18191A] font-bold'
                      : 'text-[#BDBDBD] hover:bg-[#262729] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => signOut()}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-950/30"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>خروج از حساب</span>
            </button>
          </nav>
        </aside>

        {/* Main Panel */}
        <main className="space-y-6 lg:col-span-9">
          {feedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                feedback.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                  : 'border-red-500/40 bg-red-950/30 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {!dealership && tab !== 'profile' && tab !== 'account' && (
            <div className="rounded-2xl border border-[#FFD580]/40 bg-[#262729] p-6">
              <h2 className="text-lg font-bold text-white">پروفایل نمایشگاه خود را تکمیل کنید</h2>
              <p className="mt-2 text-sm text-[#BDBDBD]">
                برای ثبت و انتشار خودروها ابتدا اطلاعات نمایشگاه را ثبت نمایید.
              </p>
              <button
                type="button"
                onClick={() => setTab('profile')}
                className="mt-4 rounded-lg bg-[#FF8C32] px-5 py-2.5 text-sm font-bold text-[#18191A]"
              >
                تکمیل پروفایل نمایشگاه
              </button>
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">تعداد کل خودروها</p>
                  <p className="mt-2 text-3xl font-extrabold text-white tabular-nums">
                    {formatNumberFa(stats.total)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">خودروهای فعال</p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-400 tabular-nums">
                    {formatNumberFa(stats.active)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">خودروهای غیرفعال</p>
                  <p className="mt-2 text-3xl font-extrabold text-amber-400 tabular-nums">
                    {formatNumberFa(stats.inactive)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">فروخته‌شده</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#FF8C32] tabular-nums">
                    {formatNumberFa(stats.sold)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">آخرین خودروهای ثبت‌شده</h2>
                  <button
                    type="button"
                    onClick={() => setTab('add')}
                    className="rounded-lg bg-[#FF8C32] px-4 py-2 text-xs font-bold text-[#18191A]"
                  >
                    + افزودن خودرو
                  </button>
                </div>
                {vehicles.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#BDBDBD]">
                    هنوز خودرویی در موجودی نمایشگاه ثبت نشده است.
                  </p>
                ) : (
                  <div className="divide-y divide-[#383838]">
                    {vehicles.slice(0, 5).map((v) => (
                      <div key={v.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <SafeImage
                            src={v.images?.[0]?.url ?? ''}
                            alt={`${v.brand} ${v.model}`}
                            className="h-12 w-16 rounded-lg object-cover"
                          />
                          <div>
                            <p className="font-brand text-sm font-bold text-white" dir="ltr">
                              {v.brand} {v.model}
                            </p>
                            <p className="text-xs text-[#BDBDBD] tabular-nums">
                              مدل {toPersianDigits(v.year)} · {formatMileage(v.mileage)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          <span className="font-bold text-[#FF8C32] tabular-nums">
                            {formatVehiclePrice(v.price, v.priceNegotiable)}
                          </span>
                          <span className="text-[#BDBDBD]">{STATUS_LABELS[v.status]}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {(tab === 'add' || editing) && (
            <VehicleForm
              initial={editing}
              onSuccess={async () => {
                setEditing(null);
                await loadData();
                setTab('inventory');
                setFeedback({ type: 'ok', text: 'اطلاعات خودرو با موفقیت ثبت شد.' });
              }}
              onCancel={() => {
                setEditing(null);
                if (tab === 'add') setTab('inventory');
              }}
            />
          )}

          {(tab === 'inventory' || tab === 'active' || tab === 'inactive') && !editing && (
            <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-white">
                  {tab === 'active'
                    ? 'خودروهای فعال'
                    : tab === 'inactive'
                      ? 'خودروهای غیرفعال و فروخته‌شده'
                      : 'مدیریت موجودی خودرو'}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('add')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF8C32] px-4 py-2 text-xs font-bold text-[#18191A]"
                >
                  <Plus className="h-4 w-4" />
                  <span>ثبت خودرو جدید</span>
                </button>
              </div>

              {busy ? (
                <p className="py-10 text-center text-sm text-[#BDBDBD]">در حال بارگذاری...</p>
              ) : filteredVehicles.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#BDBDBD]">
                  موردی در این بخش وجود ندارد.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-right text-sm">
                    <thead className="border-b border-[#383838] text-xs text-[#BDBDBD]">
                      <tr>
                        <th className="py-3 font-medium">خودرو</th>
                        <th className="py-3 font-medium">سال / کارکرد</th>
                        <th className="py-3 font-medium">قیمت</th>
                        <th className="py-3 font-medium">وضعیت</th>
                        <th className="py-3 font-medium">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#383838]">
                      {filteredVehicles.map((v) => (
                        <tr key={v.id} className="hover:bg-[#1e1f21]/60">
                          <td className="py-3.5">
                            <div className="flex items-center gap-3">
                              <SafeImage
                                src={v.images?.[0]?.url ?? ''}
                                alt={`${v.brand} ${v.model}`}
                                className="h-11 w-16 rounded-lg object-cover"
                              />
                              <div>
                                <Link to={`/vehicles/${v.id}`} className="font-brand font-bold text-white hover:text-[#FF8C32]" dir="ltr">
                                  {v.brand} {v.model}
                                </Link>
                                <p className="text-xs text-[#BDBDBD]">{v.bodyCondition}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 text-xs text-[#BDBDBD] tabular-nums">
                            {toPersianDigits(v.year)} · {formatMileage(v.mileage)}
                          </td>
                          <td className="py-3.5 font-bold text-[#FF8C32] tabular-nums">
                            {formatVehiclePrice(v.price, v.priceNegotiable)}
                          </td>
                          <td className="py-3.5">
                            <select
                              aria-label={`تغییر وضعیت ${v.brand} ${v.model}`}
                              value={v.status}
                              onChange={(e) => handleStatusChange(v.id, e.target.value as VehicleStatus)}
                              className="h-8 rounded-md border border-[#383838] bg-[#18191A] px-2 text-xs text-white"
                            >
                              {(['ACTIVE', 'INACTIVE', 'SOLD'] as VehicleStatus[]).map((st) => (
                                <option key={st} value={st}>{STATUS_LABELS[st]}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`ویرایش ${v.brand} ${v.model}`}
                                onClick={() => setEditing(v)}
                                className="rounded-lg border border-[#383838] p-2 text-[#BDBDBD] hover:border-[#FF8C32] hover:text-white"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`حذف ${v.brand} ${v.model}`}
                                onClick={() => handleDelete(v.id)}
                                className="rounded-lg border border-[#383838] p-2 text-[#BDBDBD] hover:border-red-500 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4 rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white">پروفایل نمایشگاه</h2>
                {dealership && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFD580]">
                    <ShieldCheck className="h-4 w-4" />
                    {VERIFICATION_LABELS[dealership.verificationStatus]}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dp-name" className="mb-1 block text-xs text-[#BDBDBD]">نام نمایشگاه</label>
                  <input id="dp-name" type="text" required value={dName} onChange={(e) => setDName(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="dp-manager" className="mb-1 block text-xs text-[#BDBDBD]">نام مدیر</label>
                  <input id="dp-manager" type="text" required value={dManager} onChange={(e) => setDManager(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="dp-phone" className="mb-1 block text-xs text-[#BDBDBD]">شماره تماس</label>
                  <input id="dp-phone" type="text" required value={dPhone} onChange={(e) => setDPhone(e.target.value)} className={`${inputCls} tabular-nums`} />
                </div>
                <div>
                  <label htmlFor="dp-city" className="mb-1 block text-xs text-[#BDBDBD]">شهر</label>
                  <input id="dp-city" type="text" required value={dCity} onChange={(e) => setDCity(e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label htmlFor="dp-address" className="mb-1 block text-xs text-[#BDBDBD]">آدرس نمایشگاه</label>
                <input id="dp-address" type="text" value={dAddress} onChange={(e) => setDAddress(e.target.value)} className={inputCls} />
              </div>

              <div>
                <label htmlFor="dp-desc" className="mb-1 block text-xs text-[#BDBDBD]">توضیحات</label>
                <textarea id="dp-desc" rows={4} value={dDesc} onChange={(e) => setDDesc(e.target.value)} className="w-full rounded-lg border border-[#383838] bg-[#18191A] p-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none" />
              </div>

              <button type="submit" className="h-11 rounded-lg bg-[#FF8C32] px-7 text-sm font-bold text-[#18191A] hover:bg-[#ff9c4f]">
                ذخیره اطلاعات نمایشگاه
              </button>
            </form>
          )}

          {tab === 'account' && (
            <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <h2 className="text-lg font-bold text-white">اطلاعات حساب کاربری</h2>
              <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="border-b border-[#383838] pb-3">
                  <dt className="text-xs text-[#BDBDBD]">ایمیل حساب</dt>
                  <dd className="mt-1 text-sm font-semibold text-white" dir="ltr">{user.email}</dd>
                </div>
                <div className="border-b border-[#383838] pb-3">
                  <dt className="text-xs text-[#BDBDBD]">نقش کاربری</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#FFD580]">{ROLE_LABELS[user.role]}</dd>
                </div>
                <div className="border-b border-[#383838] pb-3">
                  <dt className="text-xs text-[#BDBDBD]">نام</dt>
                  <dd className="mt-1 text-sm font-semibold text-white">{user.fullName || 'تنظیم نشده'}</dd>
                </div>
              </dl>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
