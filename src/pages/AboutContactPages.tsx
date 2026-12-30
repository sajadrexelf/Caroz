import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Link } from '../lib/router.tsx';

export function AboutPage() {
  return (
    <div className="container-caroz py-14">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="font-brand text-xs font-semibold tracking-widest text-[#FF8C32]" dir="ltr">
            ABOUT CAROZ
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-snug text-white sm:text-4xl">
            بازار حرفه‌ای خودرو، برای حرفه‌ای‌های این بازار
          </h1>
          <p className="mt-5 text-sm leading-8 text-[#BDBDBD]">
            پلتفرم caroz با هدف ایجاد یک زیرساخت متمرکز، شفاف و قابل اتکا برای نمایشگاه‌داران و فعالان حرفه‌ای صنعت خودرو طراحی شده است. در این فضا، نمایشگاه‌های تایید‌شده موجودی واقعی خود را منتشر می‌کنند، بازار را به‌صورت تخصصی جستجو می‌نمایند و ارتباطات تجاری B2B خود را با اطمینان گسترش می‌دهند.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
              <ShieldCheck className="h-6 w-6 text-[#FF8C32]" />
              <h2 className="mt-3 text-sm font-bold text-white">احراز هویت نمایشگاه‌ها</h2>
              <p className="mt-1.5 text-xs leading-6 text-[#BDBDBD]">
                تمامی نمایشگاه‌های فعال پس از بررسی مدیریت سیستم تایید می‌شوند.
              </p>
            </div>
            <div className="rounded-xl border border-[#383838] bg-[#262729] p-5">
              <MapPin className="h-6 w-6 text-[#FF8C32]" />
              <h2 className="mt-3 text-sm font-bold text-white">شبکه سراسری</h2>
              <p className="mt-1.5 text-xs leading-6 text-[#BDBDBD]">
                اتصال سریع نمایشگاه‌داران شهرهای مختلف برای تامین موجودی.
              </p>
            </div>
          </div>
          <Link
            to="/auth/register"
            className="mt-8 inline-block rounded-lg bg-[#FF8C32] px-6 py-3 text-sm font-bold text-[#18191A] hover:bg-[#ff9c4f]"
          >
            عضویت نمایشگاه‌داران
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#383838] lg:col-span-6">
          <img
            src="/assets/aistudio/__cb38f092.png"
            alt="ساختمان نمایشگاه مدرن caroz"
            className="aspect-[16/10] w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderDealership, setSenderDealership] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setFeedback('');
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName,
          senderPhone,
          senderDealership,
          message,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'خطا در ارسال پیام');
      setStatus('sent');
      setFeedback('پیام شما با موفقیت ثبت شد. تیم پشتیبانی caroz در کوتاه‌ترین زمان تماس می‌گیرد.');
      setSenderName('');
      setSenderPhone('');
      setSenderDealership('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setFeedback(err instanceof Error ? err.message : 'خطا در ارسال پیام');
    }
  };

  return (
    <div className="container-caroz py-14">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-brand text-xs font-semibold tracking-widest text-[#FF8C32]" dir="ltr">
            CONTACT US
          </p>
          <h1 className="mt-3 text-3xl font-extrabold text-white">تماس با تیم caroz</h1>
          <p className="mt-4 text-sm leading-8 text-[#BDBDBD]">
            برای راهنمایی درباره عضویت نمایشگاه، همکاری سازمانی یا پشتیبانی فنی با ما در ارتباط باشید.
          </p>

          <div className="mt-8 space-y-5 text-sm text-[#BDBDBD]">
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-[#FF8C32]" />
              <span className="tabular-nums" dir="ltr">021-88990044</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-[#FF8C32]" />
              <span dir="ltr">support@caroz.ir</span>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#FF8C32]" />
              <span>تهران، بلوار نلسون ماندلا (جردن)، برج تجارت خودرو، طبقه ۹</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[#383838] bg-[#262729] p-8">
            <h2 className="text-lg font-bold text-white">ارسال پیام</h2>
            {status === 'sent' ? (
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-5 text-sm text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{feedback}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="mb-1.5 block text-xs text-[#BDBDBD]">
                      نام و نام خانوادگی
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="h-11 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="mb-1.5 block text-xs text-[#BDBDBD]">
                      شماره تماس
                    </label>
                    <input
                      id="contact-phone"
                      type="text"
                      required
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      className="h-11 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white tabular-nums focus:border-[#FF8C32] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-dealer" className="mb-1.5 block text-xs text-[#BDBDBD]">
                    نام نمایشگاه (اختیاری)
                  </label>
                  <input
                    id="contact-dealer"
                    type="text"
                    value={senderDealership}
                    onChange={(e) => setSenderDealership(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#383838] bg-[#18191A] px-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-msg" className="mb-1.5 block text-xs text-[#BDBDBD]">
                    متن پیام
                  </label>
                  <textarea
                    id="contact-msg"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-lg border border-[#383838] bg-[#18191A] p-3 text-sm text-white focus:border-[#FF8C32] focus:outline-none"
                  />
                </div>
                {status === 'error' && <p className="text-xs text-red-400">{feedback}</p>}
                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="h-11 rounded-lg bg-[#FF8C32] px-8 text-sm font-bold text-[#18191A] hover:bg-[#ff9c4f] disabled:opacity-60"
                >
                  {status === 'sending' ? 'در حال ارسال...' : 'ثبت و ارسال پیام'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
