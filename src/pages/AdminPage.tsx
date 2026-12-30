import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Car,
  CheckCircle2,
  ClipboardCheck,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { useRouter } from '../lib/router.tsx';
import type {
  AdminActivityItem,
  DealershipProfile,
  InquiryItem,
  UserProfile,
  VehicleItem,
} from '../types/models.ts';
import {
  formatDateFa,
  formatNumberFa,
  formatVehiclePrice,
  ROLE_LABELS,
  STATUS_LABELS,
  toPersianDigits,
  VERIFICATION_LABELS,
  type UserRole,
  type VehicleStatus,
  type VerificationStatus,
} from '../utils/format.ts';

type AdminTab = 'overview' | 'users' | 'dealerships' | 'pending' | 'vehicles' | 'inquiries' | 'settings';

export function AdminPage() {
  const { user, loading } = useAuth();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState({
    users: 0,
    dealerships: 0,
    pendingDealerships: 0,
    vehicles: 0,
    activeVehicles: 0,
    inquiries: 0,
  });
  const [activities, setActivities] = useState<AdminActivityItem[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [dealershipsList, setDealershipsList] = useState<DealershipProfile[]>([]);
  const [vehiclesList, setVehiclesList] = useState<VehicleItem[]>([]);
  const [inquiriesList, setInquiriesList] = useState<InquiryItem[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      navigate('/dashboard', { replace: true });
    }
  }, [loading, user, navigate]);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    try {
      const [ovRes, uRes, dRes, vRes, iRes, sRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/users'),
        authFetch('/api/admin/dealerships'),
        authFetch('/api/admin/vehicles'),
        authFetch('/api/admin/inquiries'),
        authFetch('/api/admin/settings'),
      ]);
      if (ovRes.ok) {
        const d = await ovRes.json();
        setStats(d.stats);
        setActivities(d.recentActivities ?? []);
      }
      if (uRes.ok) setUsersList(((await uRes.json()).items) ?? []);
      if (dRes.ok) setDealershipsList(((await dRes.json()).items) ?? []);
      if (vRes.ok) setVehiclesList(((await vRes.json()).items) ?? []);
      if (iRes.ok) setInquiriesList(((await iRes.json()).items) ?? []);
      if (sRes.ok) setSettings(await sRes.json());
    } catch {
      setFeedback('خطا در بارگذاری اطلاعات پنل مدیریت');
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'ADMIN') loadAll();
  }, [user, loadAll]);

  const handleVerifyDealership = async (id: number, status: VerificationStatus) => {
    setFeedback(null);
    const res = await authFetch(`/api/admin/dealerships/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes: `تغییر وضعیت به ${VERIFICATION_LABELS[status]}` }),
    });
    if (res.ok) {
      await loadAll();
      setFeedback('وضعیت نمایشگاه با موفقیت به‌روزرسانی شد.');
    }
  };

  const handleVehicleStatus = async (id: number, status: VehicleStatus) => {
    const res = await authFetch(`/api/admin/vehicles/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAll();
      setFeedback('وضعیت آگهی به‌روزرسانی شد.');
    }
  };

  const handleDeleteVehicle = async (id: number) => {
    const res = await authFetch(`/api/admin/vehicles/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAll();
      setFeedback('آگهی خودرو حذف شد.');
    }
  };

  const handleUserRole = async (id: number, role: UserRole) => {
    const res = await authFetch(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      await loadAll();
      setFeedback('نقش کاربر به‌روزرسانی شد.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        site_name: settings['site_name'] ?? 'caroz',
        support_phone: settings['support_phone'] ?? '',
        support_email: settings['support_email'] ?? '',
        office_address: settings['office_address'] ?? '',
        require_vehicle_review: settings['require_vehicle_review'] === 'true' ? 'true' : 'false',
        allow_public_registration: settings['allow_public_registration'] === 'false' ? 'false' : 'true',
      }),
    });
    if (res.ok) setFeedback('تنظیمات سیستم ذخیره شد.');
  };

  if (loading || !user || user.role !== 'ADMIN') {
    return (
      <div className="container-caroz py-20 text-center text-sm text-[#BDBDBD]">
        در حال بررسی دسترسی مدیریت...
      </div>
    );
  }

  const pendingDealerships = dealershipsList.filter((d) => d.verificationStatus === 'PENDING');

  const sidebar: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'داشبورد مدیریت', icon: LayoutDashboard },
    { id: 'users', label: 'مدیریت کاربران', icon: Users },
    { id: 'dealerships', label: 'مدیریت نمایشگاه‌ها', icon: Building2 },
    { id: 'pending', label: `بررسی نمایشگاه‌های جدید (${toPersianDigits(pendingDealerships.length)})`, icon: ClipboardCheck },
    { id: 'vehicles', label: 'مدیریت آگهی‌ها', icon: Car },
    { id: 'inquiries', label: 'پیام‌ها و درخواست‌ها', icon: MessageSquare },
    { id: 'settings', label: 'تنظیمات سیستم', icon: Settings },
  ];

  const inputCls =
    'h-10 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none';

  return (
    <div className="container-caroz py-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="rounded-2xl border border-[#383838] bg-[#232323] p-4 lg:col-span-3 lg:self-start">
          <div className="mb-4 border-b border-[#383838] px-2 pb-4">
            <p className="font-brand text-sm font-bold text-[#FFD580]">caroz ADMIN</p>
            <p className="mt-1 text-xs text-[#BDBDBD]" dir="ltr">{user.email}</p>
          </div>
          <nav className="space-y-1" aria-label="منوی مدیریت سیستم">
            {sidebar.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setTab(item.id);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    tab === item.id
                      ? 'bg-[#FF8C32] font-bold text-[#18191A]'
                      : 'text-[#BDBDBD] hover:bg-[#262729] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="space-y-6 lg:col-span-9">
          {feedback && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              <span>{feedback}</span>
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">کاربران ثبت‌شده</p>
                  <p className="mt-2 text-3xl font-extrabold text-white tabular-nums">{formatNumberFa(stats.users)}</p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">کل نمایشگاه‌ها</p>
                  <p className="mt-2 text-3xl font-extrabold text-white tabular-nums">{formatNumberFa(stats.dealerships)}</p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">در انتظار تایید</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#FFD580] tabular-nums">{formatNumberFa(stats.pendingDealerships)}</p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">کل خودروها</p>
                  <p className="mt-2 text-3xl font-extrabold text-white tabular-nums">{formatNumberFa(stats.vehicles)}</p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">آگهی‌های فعال</p>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-400 tabular-nums">{formatNumberFa(stats.activeVehicles)}</p>
                </div>
                <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
                  <p className="text-xs text-[#BDBDBD]">پیام‌های تجاری</p>
                  <p className="mt-2 text-3xl font-extrabold text-[#FF8C32] tabular-nums">{formatNumberFa(stats.inquiries)}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
                <h2 className="text-lg font-bold text-white">آخرین فعالیت‌های مدیریتی</h2>
                <div className="mt-4 divide-y divide-[#383838]">
                  {activities.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                      <span className="text-white">{a.details || a.action}</span>
                      <span className="text-[#BDBDBD] tabular-nums">{formatDateFa(a.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'users' && (
            <div className="overflow-x-auto rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <h2 className="mb-4 text-lg font-bold text-white">مدیریت کاربران</h2>
              <table className="w-full min-w-[600px] text-right text-sm">
                <thead className="border-b border-[#383838] text-xs text-[#BDBDBD]">
                  <tr>
                    <th className="py-3 font-medium">ایمیل</th>
                    <th className="py-3 font-medium">نمایشگاه</th>
                    <th className="py-3 font-medium">نقش</th>
                    <th className="py-3 font-medium">تاریخ عضویت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#383838]">
                  {usersList.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 text-xs text-white" dir="ltr">{u.email}</td>
                      <td className="py-3 text-xs text-[#BDBDBD]">{u.dealershipName || '—'}</td>
                      <td className="py-3">
                        <select
                          aria-label={`نقش ${u.email}`}
                          value={u.role}
                          onChange={(e) => handleUserRole(u.id, e.target.value as UserRole)}
                          className="h-8 rounded border border-[#383838] bg-[#18191A] px-2 text-xs text-white"
                        >
                          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 text-xs text-[#BDBDBD] tabular-nums">
                        {u.createdAt ? formatDateFa(u.createdAt) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(tab === 'dealerships' || tab === 'pending') && (
            <div className="overflow-x-auto rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <h2 className="mb-4 text-lg font-bold text-white">
                {tab === 'pending' ? 'نمایشگاه‌های در انتظار تایید' : 'مدیریت نمایشگاه‌ها'}
              </h2>
              <table className="w-full min-w-[680px] text-right text-sm">
                <thead className="border-b border-[#383838] text-xs text-[#BDBDBD]">
                  <tr>
                    <th className="py-3 font-medium">نام نمایشگاه</th>
                    <th className="py-3 font-medium">مدیر / شهر</th>
                    <th className="py-3 font-medium">وضعیت</th>
                    <th className="py-3 font-medium">اقدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#383838]">
                  {(tab === 'pending' ? pendingDealerships : dealershipsList).map((d) => (
                    <tr key={d.id}>
                      <td className="py-3">
                        <p className="font-bold text-white">{d.name}</p>
                        <p className="text-xs text-[#BDBDBD]" dir="ltr">{d.phone}</p>
                      </td>
                      <td className="py-3 text-xs text-[#BDBDBD]">
                        {d.managerName} · {d.city}
                      </td>
                      <td className="py-3 text-xs font-semibold text-[#FFD580]">
                        {VERIFICATION_LABELS[d.verificationStatus]}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-2">
                          {d.verificationStatus !== 'VERIFIED' && (
                            <button
                              type="button"
                              onClick={() => handleVerifyDealership(d.id, 'VERIFIED')}
                              className="rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                            >
                              تایید
                            </button>
                          )}
                          {d.verificationStatus === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleVerifyDealership(d.id, 'REJECTED')}
                              className="rounded bg-red-600/80 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500"
                            >
                              رد درخواست
                            </button>
                          )}
                          {d.verificationStatus === 'VERIFIED' && (
                            <button
                              type="button"
                              onClick={() => handleVerifyDealership(d.id, 'SUSPENDED')}
                              className="rounded border border-amber-500/60 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-950/40"
                            >
                              تعلیق
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'vehicles' && (
            <div className="overflow-x-auto rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <h2 className="mb-4 text-lg font-bold text-white">مدیریت آگهی خودروها</h2>
              <table className="w-full min-w-[700px] text-right text-sm">
                <thead className="border-b border-[#383838] text-xs text-[#BDBDBD]">
                  <tr>
                    <th className="py-3 font-medium">خودرو</th>
                    <th className="py-3 font-medium">نمایشگاه</th>
                    <th className="py-3 font-medium">قیمت</th>
                    <th className="py-3 font-medium">وضعیت</th>
                    <th className="py-3 font-medium">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#383838]">
                  {vehiclesList.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 font-brand text-xs font-bold text-white" dir="ltr">
                        {v.brand} {v.model} ({v.year})
                      </td>
                      <td className="py-3 text-xs text-[#BDBDBD]">{v.dealershipName}</td>
                      <td className="py-3 text-xs font-bold text-[#FF8C32] tabular-nums">
                        {formatVehiclePrice(v.price, v.priceNegotiable)}
                      </td>
                      <td className="py-3">
                        <select
                          aria-label={`وضعیت ${v.brand} ${v.model}`}
                          value={v.status}
                          onChange={(e) => handleVehicleStatus(v.id, e.target.value as VehicleStatus)}
                          className="h-8 rounded border border-[#383838] bg-[#18191A] px-2 text-xs text-white"
                        >
                          {(Object.keys(STATUS_LABELS) as VehicleStatus[]).map((st) => (
                            <option key={st} value={st}>{STATUS_LABELS[st]}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          aria-label={`حذف آگهی ${v.brand} ${v.model}`}
                          onClick={() => handleDeleteVehicle(v.id)}
                          className="rounded border border-[#383838] p-1.5 text-[#BDBDBD] hover:border-red-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <h2 className="mb-4 text-lg font-bold text-white">پیام‌ها و درخواست‌های تجاری</h2>
              {inquiriesList.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#BDBDBD]">پیامی ثبت نشده است.</p>
              ) : (
                <div className="space-y-4">
                  {inquiriesList.map((inq) => (
                    <div key={inq.id} className="rounded-xl border border-[#383838] bg-[#18191A] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white">
                          {inq.senderName}
                          {inq.senderDealership ? ` (${inq.senderDealership})` : ''}
                        </span>
                        <span className="text-[#FFD580] tabular-nums" dir="ltr">{inq.senderPhone}</span>
                      </div>
                      {(inq.vehicleLabel || inq.dealershipName) && (
                        <p className="mt-1 text-[11px] text-[#BDBDBD]">
                          موضوع: {inq.vehicleLabel ?? 'تماس عمومی'} {inq.dealershipName ? `— ${inq.dealershipName}` : ''}
                        </p>
                      )}
                      <p className="mt-2 text-xs leading-6 text-[#BDBDBD]">{inq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-4 rounded-2xl border border-[#383838] bg-[#262729] p-6">
              <h2 className="text-lg font-bold text-white">تنظیمات سیستم</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="st-name" className="mb-1 block text-xs text-[#BDBDBD]">نام برند</label>
                  <input
                    id="st-name"
                    type="text"
                    value={settings['site_name'] ?? ''}
                    onChange={(e) => setSettings((s) => ({ ...s, site_name: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="st-phone" className="mb-1 block text-xs text-[#BDBDBD]">شماره پشتیبانی</label>
                  <input
                    id="st-phone"
                    type="text"
                    value={settings['support_phone'] ?? ''}
                    onChange={(e) => setSettings((s) => ({ ...s, support_phone: e.target.value }))}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="st-email" className="mb-1 block text-xs text-[#BDBDBD]">ایمیل پشتیبانی</label>
                  <input
                    id="st-email"
                    type="email"
                    value={settings['support_email'] ?? ''}
                    onChange={(e) => setSettings((s) => ({ ...s, support_email: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="st-addr" className="mb-1 block text-xs text-[#BDBDBD]">نشانی دفتر مرکزی</label>
                  <input
                    id="st-addr"
                    type="text"
                    value={settings['office_address'] ?? ''}
                    onChange={(e) => setSettings((s) => ({ ...s, office_address: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={settings['require_vehicle_review'] === 'true'}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, require_vehicle_review: e.target.checked ? 'true' : 'false' }))
                  }
                  className="h-4 w-4 accent-[#FF8C32]"
                />
                <span>آگهی‌های جدید پیش از انتشار نیاز به تایید ادمین داشته باشند</span>
              </label>
              <button type="submit" className="h-11 rounded-lg bg-[#FF8C32] px-7 text-sm font-bold text-[#18191A]">
                ذخیره تنظیمات
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
