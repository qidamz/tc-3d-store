import { useMemo, useState } from 'react';
import {
  Search,
  TrendingDown,
  TrendingUp,
  ArrowUpDown,
  Package,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import type {
  CmhTier,
  CommodityCode,
  ProductPerformance,
  SalesDashboardData,
} from '../types/sales';
import { formatIDR, formatSignedPct } from '../lib/sheetParser';
import { CommodityFurnitureIcon } from './FurnitureIcons';

interface CommodityTabProps {
  data: SalesDashboardData;
}

type PeriodView = 'current' | 'ly' | 'lm' | 'compare';
type TopSortMode = 'value' | 'qty';

export function CommodityTab({ data }: CommodityTabProps) {
  const [periodView, setPeriodView] = useState<PeriodView>('compare');
  const [selectedCommodity, setSelectedCommodity] = useState<'ALL' | CommodityCode>('ALL');
  const [selectedCmh, setSelectedCmh] = useState<'ALL' | CmhTier>('ALL');
  const [topSortMode, setTopSortMode] = useState<TopSortMode>('value');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data.products.filter((p) => {
      if (selectedCommodity !== 'ALL' && p.commodity !== selectedCommodity) return false;
      if (selectedCmh !== 'ALL' && String(p.cmh).toUpperCase() !== selectedCmh) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      if (periodView === 'ly') return p.lyValue > 0 || p.lyQty > 0;
      if (periodView === 'lm') return p.lmValue > 0 || p.lmQty > 0;
      return p.currentValue > 0 || p.currentQty > 0;
    });

    return [...list].sort((a, b) => {
      if (periodView === 'ly') {
        return topSortMode === 'value' ? b.lyValue - a.lyValue : b.lyQty - a.lyQty;
      }
      if (periodView === 'lm') {
        return topSortMode === 'value' ? b.lmValue - a.lmValue : b.lmQty - a.lmQty;
      }
      return topSortMode === 'value'
        ? b.currentValue - a.currentValue
        : b.currentQty - a.currentQty || b.currentValue - a.currentValue;
    });
  }, [data.products, selectedCommodity, selectedCmh, searchQuery, periodView, topSortMode]);

  const displayedProducts = filteredProducts.slice(0, 20);

  const getProductValue = (p: ProductPerformance) =>
    periodView === 'ly' ? p.lyValue : periodView === 'lm' ? p.lmValue : p.currentValue;
  const getProductQty = (p: ProductPerformance) =>
    periodView === 'ly' ? p.lyQty : periodView === 'lm' ? p.lmQty : p.currentQty;

  const totalCurrentVal = data.commodities.reduce((s, c) => s + c.currentValue, 0);
  const totalLyVal = data.commodities.reduce((s, c) => s + c.lyValue, 0);
  const totalLmVal = data.commodities.reduce((s, c) => s + c.lmValue, 0);

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
            <span>Resume Produk</span>
            <span aria-hidden="true">·</span>
            <span>BB01 – BB05</span>
            <span aria-hidden="true">·</span>
            <span>CORE / MEDIUM / HIGH</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-neutral-950 dark:text-neutral-50">
            Komoditas &amp; Produk
          </h1>
        </div>

        {/* Segmented Period Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto self-start md:self-auto pb-1">
          {(
            [
              { id: 'compare', label: 'Perbandingan' },
              { id: 'current', label: 'Bulan Berjalan' },
              { id: 'ly', label: 'LY 2025' },
              { id: 'lm', label: 'LM' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriodView(tab.id)}
              className={`px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-lg border-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                periodView === tab.id
                  ? 'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]'
                  : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Resume Produk by Commodity (BB01..BB05) with Furniture Icons */}
      <section className="brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b-2 border-neutral-950 dark:border-neutral-700">
          <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100">
            Resume Commodity (BB01 – BB05)
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono font-bold tabular-nums text-neutral-700 dark:text-neutral-300">
            <span>Berjalan: {formatIDR(totalCurrentVal, true)}</span>
            <span aria-hidden="true">·</span>
            <span>LY: {formatIDR(totalLyVal, true)}</span>
            <span aria-hidden="true">·</span>
            <span>LM: {formatIDR(totalLmVal, true)}</span>
          </div>
        </div>

        <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0 mt-2">
          <table className="w-full text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="border-b-2 border-neutral-950 dark:border-neutral-700 text-xs font-bold text-neutral-600 dark:text-neutral-400">
                <th className="py-3 pr-4">Komoditas</th>
                <th className="py-3 px-3 text-right">Bulan Berjalan</th>
                <th className="py-3 px-3 text-right">LY ({data.lyPeriodLabel})</th>
                <th className="py-3 px-3 text-right">LM ({data.lmPeriodLabel})</th>
                <th className="py-3 px-3 text-right">Growth LY</th>
                <th className="py-3 pl-3 text-right">Growth LM</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-neutral-200 dark:divide-neutral-800 text-sm">
              {data.commodities.map((c) => {
                const isSelected = selectedCommodity === c.code;
                return (
                  <tr
                    key={c.code}
                    onClick={() =>
                      setSelectedCommodity((prev) => (prev === c.code ? 'ALL' : c.code))
                    }
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#B9FF66]/45 dark:bg-[#B9FF66]/15'
                        : 'hover:bg-[#F4F1EA]/80 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 flex items-center justify-center shrink-0 text-neutral-950 dark:text-[#B9FF66]">
                          <CommodityFurnitureIcon code={c.code} className="w-5 h-5" />
                        </span>
                        <div>
                          <div className="font-extrabold text-neutral-950 dark:text-neutral-100">
                            {c.code} · {c.name}
                          </div>
                          <div className="text-xs text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
                            Share {c.sharePct.toFixed(1)}% · {c.currentQty} pcs
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                      <div className="font-extrabold text-neutral-950 dark:text-neutral-100">
                        {formatIDR(c.currentValue)}
                      </div>
                      <div className="text-xs text-neutral-600 dark:text-neutral-400">
                        {c.currentQty} pcs
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                      <div className="font-semibold text-neutral-800 dark:text-neutral-300">
                        {formatIDR(c.lyValue)}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">{c.lyQty} pcs</div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                      <div className="font-semibold text-neutral-800 dark:text-neutral-300">
                        {formatIDR(c.lmValue)}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">{c.lmQty} pcs</div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1 font-extrabold ${
                          c.growthLyPct >= 0
                            ? 'text-emerald-700 dark:text-[#B9FF66]'
                            : 'text-rose-700 dark:text-[#FF6B6B]'
                        }`}
                      >
                        {c.growthLyPct >= 0 ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" />
                        )}
                        {formatSignedPct(c.growthLyPct)}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 text-right font-mono tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1 font-extrabold ${
                          c.growthLmPct >= 0
                            ? 'text-emerald-700 dark:text-[#B9FF66]'
                            : 'text-rose-700 dark:text-[#FF6B6B]'
                        }`}
                      >
                        {c.growthLmPct >= 0 ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" />
                        )}
                        {formatSignedPct(c.growthLmPct)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. CMH Segmentation & Auto-Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
            <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100">
              Segmentasi CMH (CORE · MEDIUM · HIGH)
            </h2>
            <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
              Ketuk untuk filter
            </span>
          </div>

          <div className="divide-y-2 divide-neutral-200 dark:divide-neutral-800 mt-1">
            {data.cmh.map((row) => {
              const active = selectedCmh === row.tier;
              const val =
                periodView === 'ly'
                  ? row.lyValue
                  : periodView === 'lm'
                  ? row.lmValue
                  : row.currentValue;
              const qty =
                periodView === 'ly' ? row.lyQty : periodView === 'lm' ? row.lmQty : row.currentQty;

              return (
                <button
                  key={row.tier}
                  type="button"
                  onClick={() =>
                    setSelectedCmh((prev) => (prev === row.tier ? 'ALL' : row.tier))
                  }
                  className={`w-full py-3.5 px-3 -mx-3 rounded-lg text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B9FF66]/55 dark:bg-[#B9FF66]/20'
                      : 'hover:bg-[#F4F1EA]/70 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-extrabold text-sm text-neutral-950 dark:text-neutral-100">
                        {row.tier}
                      </div>
                      <div className="text-xs text-neutral-600 dark:text-neutral-400 font-mono tabular-nums mt-0.5">
                        {qty} pcs · Share {row.sharePct.toFixed(1)}% · LY {formatSignedPct(row.growthLyPct)} · LM {formatSignedPct(row.growthLmPct)}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-base font-extrabold text-neutral-950 dark:text-neutral-100">
                        {formatIDR(val)}
                      </div>
                      <div className="text-xs text-neutral-600 dark:text-neutral-400">
                        LY {formatIDR(row.lyValue, true)} · LM {formatIDR(row.lmValue, true)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Auto-Generated Product Summary */}
        <section className="lg:col-span-6 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
            <Sparkles className="w-4 h-4 text-neutral-950 dark:text-[#B9FF66] shrink-0" />
            <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100">
              Summary Product Generate Otomatis
            </h2>
          </div>

          {data.autoSummary.worstCommodity && (
            <div className="p-4 rounded-lg bg-[#FF6B6B]/20 dark:bg-rose-950/40 border-2 border-neutral-950 dark:border-rose-400 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-neutral-950 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Minus Growth Tertinggi: {data.autoSummary.worstCommodity.code} ·{' '}
                  {data.autoSummary.worstCommodity.name}
                </span>
              </div>
              <p className="text-xs text-neutral-900 dark:text-rose-100 font-mono font-semibold tabular-nums">
                LY {formatSignedPct(data.autoSummary.worstCommodity.growthLyPct)} (
                {formatIDR(data.autoSummary.worstCommodity.deltaLyValue, true)} /{' '}
                {data.autoSummary.worstCommodity.deltaLyQty} pcs) · LM{' '}
                {formatSignedPct(data.autoSummary.worstCommodity.growthLmPct)} (
                {formatIDR(data.autoSummary.worstCommodity.deltaLmValue, true)} /{' '}
                {data.autoSummary.worstCommodity.deltaLmQty} pcs)
              </p>
            </div>
          )}

          <div className="space-y-3 text-xs leading-relaxed text-neutral-800 dark:text-neutral-300">
            {data.autoSummary.topDecliningProducts.length > 0 && (
              <div>
                <div className="font-extrabold text-neutral-950 dark:text-neutral-100 mb-1">
                  Produk Penurunan Terbesar (Value &amp; Qty vs LY / LM)
                </div>
                <ul className="space-y-1.5">
                  {data.autoSummary.topDecliningProducts.slice(0, 3).map((p) => (
                    <li key={p.sku} className="flex items-start justify-between gap-3">
                      <span className="truncate font-medium">
                        • {p.name} ({p.commodity})
                      </span>
                      <span className="font-mono font-bold tabular-nums text-rose-700 dark:text-[#FF6B6B] shrink-0">
                        Skrg {p.currentQty} | LY {p.lyQty} | LM {p.lmQty} pcs
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {data.autoSummary.positiveCommodities.length > 0 && (
              <div className="pt-2 border-t-2 border-neutral-200 dark:border-neutral-800">
                <div className="font-extrabold text-neutral-950 dark:text-neutral-100 mb-1">
                  Highlight Positif Komoditas &amp; Qty Produk
                </div>
                <ul className="space-y-1.5">
                  {data.autoSummary.positiveCommodities.map((c) => (
                    <li key={c.code} className="flex items-start justify-between gap-3">
                      <span className="font-medium">
                        • {c.code} {c.name} ({c.currentQty} pcs)
                      </span>
                      <span className="font-mono font-bold tabular-nums text-emerald-700 dark:text-[#B9FF66] shrink-0">
                        LY {formatSignedPct(c.growthLyPct)} · LM {formatSignedPct(c.growthLmPct)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 3. Penjualan Produk Tertinggi by Qty & Value */}
      <section className="brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100">
              Penjualan Produk Tertinggi (by Value &amp; Qty)
            </h2>
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400 mt-0.5">
              Menampilkan {displayedProducts.length} dari {filteredProducts.length} SKU komoditas BB
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial min-w-[210px]">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari SKU atau nama produk..."
                className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTopSortMode('value')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold rounded-lg border-2 cursor-pointer whitespace-nowrap ${
                  topSortMode === 'value'
                    ? 'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-300'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>By Value</span>
              </button>
              <button
                type="button"
                onClick={() => setTopSortMode('qty')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold rounded-lg border-2 cursor-pointer whitespace-nowrap ${
                  topSortMode === 'qty'
                    ? 'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-300'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>By Qty</span>
              </button>
            </div>
          </div>
        </div>

        {/* Commodity & CMH Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-4 pb-4 border-b-2 border-neutral-950 dark:border-neutral-700">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['ALL', 'BB01', 'BB02', 'BB03', 'BB04', 'BB05'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedCommodity(code)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border-2 ${
                  selectedCommodity === code
                    ? 'bg-neutral-950 dark:bg-[#B9FF66] text-white dark:text-neutral-950 border-neutral-950 dark:border-neutral-950'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-400'
                }`}
              >
                {code === 'ALL' ? 'Semua BB' : code}
              </button>
            ))}
          </div>

          <span aria-hidden="true" className="text-neutral-400 hidden sm:inline font-bold">
            |
          </span>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['ALL', 'CORE', 'MEDIUM', 'HIGH'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setSelectedCmh(tier)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer border-2 ${
                  selectedCmh === tier
                    ? 'bg-[#FFE600] text-neutral-950 border-neutral-950'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-400'
                }`}
              >
                {tier === 'ALL' ? 'Semua CMH' : tier}
              </button>
            ))}
          </div>
        </div>

        {displayedProducts.length === 0 ? (
          <div className="py-10 text-center text-sm font-semibold text-neutral-500 dark:text-neutral-400">
            Tidak ada produk yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="divide-y-2 divide-neutral-200 dark:divide-neutral-800">
            {displayedProducts.map((p, idx) => (
              <div
                key={`${p.sku}-${idx}`}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-800 text-xs font-mono font-extrabold text-neutral-950 dark:text-neutral-100 flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-neutral-950 dark:text-neutral-100 truncate">
                      {p.name}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      <span className="font-mono">{p.sku}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.commodity}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.cmh}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-sm font-extrabold text-neutral-950 dark:text-neutral-100">
                    {formatIDR(getProductValue(p))}
                  </div>
                  <div className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    {getProductQty(p)} pcs · LY {p.lyQty} · LM {p.lmQty}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
