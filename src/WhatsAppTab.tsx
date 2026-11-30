import { useMemo, useState } from 'react';
import { Copy, Check, Send, RotateCcw } from 'lucide-react';
import type { SalesDashboardData } from '../types/sales';
import { buildWhatsAppMessage, type WhatsAppReportOverrides } from '../lib/sheetParser';

interface WhatsAppTabProps {
  data: SalesDashboardData;
}

const DEFAULT_PROMOS = [
  'Promo 30% Cabinet Selected',
  'Extra Disc 30% CT Medium-High bundling Sofa Brand Living',
  'BOGO Series Cabinet Display',
  'ADDED 15% LAST STOCK',
];

const DEFAULT_ACTIVITIES = [
  'Tools Bundling Sofa brand X CT',
  'STR produk baru',
  'LSM Produk DS 3-6 bulan',
];

export function WhatsAppTab({ data }: WhatsAppTabProps) {
  const [recipients, setRecipients] = useState('Pak Reygi, Pak Ipay, Pak Bayu');
  const [monthLabel, setMonthLabel] = useState(data.periodLabel || 'November 2026');
  const [smtTotalLabel, setSmtTotalLabel] = useState(String(data.smt.total || 32));
  const [promosText, setPromosText] = useState(DEFAULT_PROMOS.join('\n'));
  const [activitiesText, setActivitiesText] = useState(DEFAULT_ACTIVITIES.join('\n'));
  const [actionPlan2, setActionPlan2] = useState(
    data.autoSummary.recommendedActionPlan ||
      'Dibantu generate prospek follow-up customer potensial & penawaran bundling sofa + coffee table.'
  );
  const [copied, setCopied] = useState(false);

  const overrides: WhatsAppReportOverrides = useMemo(
    () => ({
      recipients,
      monthLabel,
      smtTotalLabel,
      promos: promosText.split('\n').map((s) => s.trim()),
      activities: activitiesText.split('\n').map((s) => s.trim()),
      actionPlan2,
      closingNote: '',
    }),
    [recipients, monthLabel, smtTotalLabel, promosText, activitiesText, actionPlan2]
  );

  const message = useMemo(() => buildWhatsAppMessage(data, overrides), [data, overrides]);

  const whatsappHref = useMemo(() => {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }, [message]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = message;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReset = () => {
    setRecipients('Pak Reygi, Pak Ipay, Pak Bayu');
    setMonthLabel(data.periodLabel || 'November 2026');
    setSmtTotalLabel(String(data.smt.total || 32));
    setPromosText(DEFAULT_PROMOS.join('\n'));
    setActivitiesText(DEFAULT_ACTIVITIES.join('\n'));
    setActionPlan2(
      data.autoSummary.recommendedActionPlan ||
        'Dibantu generate prospek follow-up customer potensial & penawaran bundling sofa + coffee table.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
            <span>Direct Report WhatsApp</span>
            <span aria-hidden="true">·</span>
            <span>Terisi Otomatis dari Sheet YTD &amp; Master</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-neutral-950 dark:text-neutral-50">
            Generator Laporan WhatsApp
          </h1>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="brutal-btn inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg bg-white dark:bg-neutral-900 text-xs font-bold text-neutral-950 dark:text-neutral-100 cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Template</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Editable Parameters */}
        <section className="lg:col-span-5 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
            Penyesuaian Isian Laporan
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Penerima Laporan
              </label>
              <input
                type="text"
                value={recipients}
                onChange={(e) => setRecipients(e.target.value)}
                className="w-full px-3 py-2 min-h-[42px] rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-sm font-medium text-neutral-950 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Bulan Berjalan
                </label>
                <input
                  type="text"
                  value={monthLabel}
                  onChange={(e) => setMonthLabel(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-sm font-medium text-neutral-950 dark:text-neutral-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Jumlah SMT
                </label>
                <input
                  type="text"
                  value={smtTotalLabel}
                  onChange={(e) => setSmtTotalLabel(e.target.value)}
                  className="w-full px-3 py-2 min-h-[42px] rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-sm font-mono font-bold text-neutral-950 dark:text-neutral-100 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Daftar Promo (1 baris = 1 poin)
              </label>
              <textarea
                rows={4}
                value={promosText}
                onChange={(e) => setPromosText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium leading-relaxed text-neutral-950 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Activity yang Sudah Dilakukan
              </label>
              <textarea
                rows={3}
                value={activitiesText}
                onChange={(e) => setActivitiesText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium leading-relaxed text-neutral-950 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Action Plan #2 (Otomatis dari Data)
                </label>
                <button
                  type="button"
                  onClick={() => setActionPlan2(data.autoSummary.recommendedActionPlan || '')}
                  className="text-[11px] font-extrabold underline decoration-2 text-neutral-950 dark:text-[#B9FF66] cursor-pointer"
                >
                  Generate dari Data
                </button>
              </div>
              <textarea
                rows={3}
                value={actionPlan2}
                onChange={(e) => setActionPlan2(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium leading-relaxed text-neutral-950 dark:text-neutral-100 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Right: Live WhatsApp Preview */}
        <section className="lg:col-span-7 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
            <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100">
              Pratinjau Pesan WhatsApp
            </h2>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-lg bg-[#FFE600] text-xs font-extrabold text-neutral-950 cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Tersalin!' : 'Salin Pesan'}</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="brutal-btn inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg bg-[#B9FF66] text-neutral-950 text-xs font-extrabold whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>Kirim ke WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-lg bg-[#F4F1EA] dark:bg-neutral-950 border-2 border-neutral-950 dark:border-neutral-700 max-h-[560px] overflow-y-auto">
            <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-neutral-950 dark:text-neutral-200">
              {message}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
