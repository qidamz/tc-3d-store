import { useMemo, useState } from 'react';
import {
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Users,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  ArrowDownRight,
  ArrowUpRight,
  Box,
} from 'lucide-react';
import type { SalesDashboardData, SmtMember } from '../types/sales';
import { formatIDR, formatPlainNumber, formatSignedPct } from '../lib/sheetParser';

interface OverviewTabProps {
  data: SalesDashboardData;
  selectedMonthIndex: number;
  onSelectMonth: (index: number) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onGoToWhatsApp: () => void;
  onGoToCommodity: () => void;
  onGoToOffice3D: () => void;
}

export function OverviewTab({
  data,
  selectedMonthIndex,
  onSelectMonth,
  isDark,
  onToggleDark,
  onGoToWhatsApp,
  onGoToCommodity,
  onGoToOffice3D,
}: OverviewTabProps) {
  const [showSmtList, setShowSmtList] = useState(false);
  const [smtFilter, setSmtFilter] = useState<'ALL' | 'STAR' | 'AVERAGE' | 'POOR'>('ALL');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const selectedMonthRow = useMemo(() => {
    return (
      data.monthlyYtd.find((m) => m.monthIndex === selectedMonthIndex) ||
      data.monthlyYtd.find((m) => m.month.toLowerCase() === data.activeMonthName.toLowerCase()) ||
      data.monthlyYtd[data.monthlyYtd.length - 1]
    );
  }, [data.monthlyYtd, selectedMonthIndex, data.activeMonthName]);

  const isResumeActiveMonth =
    selectedMonthRow?.month.toLowerCase() === data.activeMonthName.toLowerCase();

  // Compute displayed KPI values (exact P2..P10 for active month, or selected month's YTD columns)
  const displayKpi = useMemo(() => {
    if (isResumeActiveMonth || !selectedMonthRow) {
      return {
        label: data.periodLabel,
        target: data.kpi.target,
        mtd: data.kpi.mtd,
        pctMtd: data.kpi.pctMtd,
        shouldBeMtd: data.kpi.shouldBeMtd,
        gapValue: data.kpi.gapValue,
        gapPct: data.kpi.gapPct,
        growthLyPct: data.kpi.growthLyPct,
        growthLyValue: data.kpi.growthLyValue,
        growthLmPct: data.kpi.growthLmPct,
        growthLmValue: data.kpi.growthLmValue,
        productivity: data.kpi.productivity,
        productivityShouldBe: data.kpi.productivityShouldBe,
        standardPacePct: data.standardPacePct,
      };
    }

    const prevMonthRow = data.monthlyYtd.find(
      (m) => m.monthIndex === selectedMonthRow.monthIndex - 1
    );
    const target = selectedMonthRow.target2026;
    const mtd = selectedMonthRow.actual2026;
    const pctMtd = selectedMonthRow.ach2026Pct || (target > 0 ? (mtd / target) * 100 : 0);
    const gapValue = mtd - target;
    const gapPct = pctMtd - 100;
    const lyActual = selectedMonthRow.actual2025;
    const growthLyValue = mtd - lyActual;
    const growthLyPct = lyActual > 0 ? (growthLyValue / lyActual) * 100 : 0;
    const lmActual = prevMonthRow?.actual2026 || 0;
    const growthLmValue = lmActual > 0 ? mtd - lmActual : 0;
    const growthLmPct = lmActual > 0 ? (growthLmValue / lmActual) * 100 : 0;
    const productivity =
      selectedMonthRow.productivity ||
      (selectedMonthRow.squareMeter > 0 ? mtd / selectedMonthRow.squareMeter : 0);
    const productivityShouldBe =
      selectedMonthRow.squareMeter > 0 ? target / selectedMonthRow.squareMeter : 0;

    return {
      label: `${selectedMonthRow.month} 2026`,
      target,
      mtd,
      pctMtd,
      shouldBeMtd: target,
      gapValue,
      gapPct,
      growthLyPct,
      growthLyValue,
      growthLmPct,
      growthLmValue,
      productivity,
      productivityShouldBe,
      standardPacePct: 100,
    };
  }, [data, isResumeActiveMonth, selectedMonthRow]);

  // SVG Ring calculation
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const clampedPct = Math.max(0, Math.min(100, displayKpi.pctMtd));
  const strokeDashoffset = ringCircumference * (1 - clampedPct / 100);
  const paceClamped = Math.max(0, Math.min(100, displayKpi.standardPacePct));

  const prodRatio =
    displayKpi.productivityShouldBe > 0
      ? Math.min(100, (displayKpi.productivity / displayKpi.productivityShouldBe) * 100)
      : 0;

  const filteredSmtMembers: SmtMember[] = useMemo(() => {
    if (smtFilter === 'ALL') return data.smt.members;
    return data.smt.members.filter((m) => m.category === smtFilter);
  }, [data.smt.members, smtFilter]);

  const maxMonthlyBar = useMemo(() => {
    return Math.max(
      1,
      ...data.monthlyYtd.map((m) => Math.max(m.target2026, m.actual2026, m.actual2025))
    );
  }, [data.monthlyYtd]);

  const inspectedMonth =
    hoveredMonthIdx !== null
      ? data.monthlyYtd[hoveredMonthIdx]
      : selectedMonthRow || data.monthlyYtd[10];

  const sourceLabel =
    data.sourceMode === 'google-oauth'
      ? 'Google Sheets API'
      : data.sourceMode === 'gas-webapp'
      ? 'GAS Web App'
      : 'Spreadsheet Live';

  return (
    <div className="space-y-6">
      {/* Workspace Context Bar (No pills, clean typographic separators) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>Dept Table &amp; Cabinet</span>
            <span aria-hidden="true">·</span>
            <span>{displayKpi.label}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{data.squareMeter} m²</span>
            <span aria-hidden="true">·</span>
            <span>{sourceLabel}</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-slate-100">
            Ringkasan Pencapaian Sales
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleDark}
            className="hidden lg:inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
          <button
            type="button"
            onClick={onGoToOffice3D}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Box className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Kantor 3D</span>
          </button>
          <button
            type="button"
            onClick={onGoToWhatsApp}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Kirim Laporan WA</span>
          </button>
        </div>
      </div>

      {/* Horizontal Month Scroller (Interactive Filter Controls) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {data.monthlyYtd.map((m) => {
          const active = m.monthIndex === selectedMonthRow?.monthIndex;
          const isCurrentSheetMonth =
            m.month.toLowerCase() === data.activeMonthName.toLowerCase();
          return (
            <button
              key={m.month}
              type="button"
              onClick={() => onSelectMonth(m.monthIndex)}
              className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {m.month.slice(0, 3)}
              {isCurrentSheetMonth ? ' *' : ''}
            </button>
          );
        })}
      </div>

      {/* Hero Section: 12-Col Responsive Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Primary Focal Anchor: MTD Achievement & Target */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Pencapaian MTD Dept</span>
                <span aria-hidden="true">·</span>
                <span>{displayKpi.label}</span>
              </div>

              <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-50">
                {formatIDR(displayKpi.mtd)}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                <span>
                  Target:{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatIDR(displayKpi.target)}
                  </strong>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  |
                </span>
                <span>
                  Standar Pace:{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {paceClamped.toFixed(0)}%
                  </strong>
                </span>
              </div>

              <div className="pt-1 flex items-center gap-2 text-xs font-medium">
                {displayKpi.gapPct >= 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Melampaui standar MTD ({formatSignedPct(displayKpi.gapPct)})</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Belum mencapai standar ({formatSignedPct(displayKpi.gapPct)} dari pace)</span>
                  </span>
                )}
              </div>
            </div>

            {/* Radial Achievement Ring */}
            <div className="relative w-32 h-32 shrink-0 self-start sm:self-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="10"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                {/* Pace reference marker */}
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="10"
                  strokeDasharray={`${(paceClamped / 100) * ringCircumference} ${ringCircumference}`}
                  className="stroke-slate-300/60 dark:stroke-slate-700/70"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeDashoffset}
                  className={
                    displayKpi.gapPct >= 0
                      ? 'stroke-emerald-600 dark:stroke-emerald-400 transition-all duration-500'
                      : 'stroke-amber-600 dark:stroke-amber-400 transition-all duration-500'
                  }
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {displayKpi.pctMtd.toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Ach MTD</span>
              </div>
            </div>
          </div>

          {/* Hairline-separated 3-column metrics strip */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x sm:divide-slate-100 dark:sm:divide-slate-800">
            <div className="sm:pr-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Should Be MTD</div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatIDR(displayKpi.shouldBeMtd)}
              </div>
            </div>
            <div className="sm:px-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">GAP Value</div>
              <div
                className={`mt-1 text-base font-semibold font-mono tabular-nums flex items-center gap-1 ${
                  displayKpi.gapValue >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {displayKpi.gapValue >= 0 ? (
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 shrink-0" />
                )}
                <span>{formatIDR(displayKpi.gapValue)}</span>
              </div>
            </div>
            <div className="sm:pl-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">GAP Persentase</div>
              <div
                className={`mt-1 text-base font-semibold font-mono tabular-nums ${
                  displayKpi.gapPct >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {formatSignedPct(displayKpi.gapPct)}
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Growth LY / LM & Productivity */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Growth Versus LY & LM */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-slate-100">
                Growth vs LY &amp; LM
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Value &amp; Persentase</span>
            </div>

            <div className="grid grid-cols-2 gap-4 divide-x divide-slate-100 dark:divide-slate-800">
              <div className="pr-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  vs LY ({data.lyPeriodLabel})
                </div>
                <div
                  className={`mt-1.5 flex items-center gap-1.5 text-xl font-bold font-mono tabular-nums ${
                    displayKpi.growthLyPct >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {displayKpi.growthLyPct >= 0 ? (
                    <TrendingUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <TrendingDown className="w-4 h-4 shrink-0" />
                  )}
                  <span>{formatSignedPct(displayKpi.growthLyPct)}</span>
                </div>
                <div className="mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {formatIDR(displayKpi.growthLyValue, true)}
                </div>
              </div>

              <div className="pl-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  vs LM ({data.lmPeriodLabel})
                </div>
                <div
                  className={`mt-1.5 flex items-center gap-1.5 text-xl font-bold font-mono tabular-nums ${
                    displayKpi.growthLmPct >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {displayKpi.growthLmPct >= 0 ? (
                    <TrendingUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <TrendingDown className="w-4 h-4 shrink-0" />
                  )}
                  <span>{formatSignedPct(displayKpi.growthLmPct)}</span>
                </div>
                <div className="mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {formatIDR(displayKpi.growthLmValue, true)}
                </div>
              </div>
            </div>
          </section>

          {/* Productivity Place */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold font-display text-slate-900 dark:text-slate-100">
                Productivity Square ({data.squareMeter} m²)
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {prodRatio.toFixed(1)}% dari standar
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Aktual (P7)</div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  Rp {formatPlainNumber(displayKpi.productivity)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500 dark:text-slate-400">Standar Hari Ini (P8)</div>
                <div className="text-sm font-semibold font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  Rp {formatPlainNumber(displayKpi.productivityShouldBe)}
                </div>
              </div>
            </div>

            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  prodRatio >= 100 ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
                style={{ width: `${Math.max(4, prodRatio)}%` }}
              />
            </div>
          </section>
        </div>
      </div>

      {/* Quick Snapshot: Commodity Highlight + SMT People */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* YTD 12-Month Trend Chart */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold font-display text-slate-900 dark:text-slate-100">
                Tren Penjualan YTD 2026 vs 2025
              </h2>
              {inspectedMonth && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {inspectedMonth.month}:
                  </span>
                  <span className="font-mono tabular-nums">
                    Akt {formatIDR(inspectedMonth.actual2026, true)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Tgt {formatIDR(inspectedMonth.target2026, true)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    LY {formatIDR(inspectedMonth.actual2025, true)}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                2026
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 dark:bg-slate-600 inline-block" />
                Target
              </span>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end h-44 pt-4">
            {data.monthlyYtd.map((m, idx) => {
              const targetH = Math.round((m.target2026 / maxMonthlyBar) * 100);
              const actualH = Math.round((m.actual2026 / maxMonthlyBar) * 100);
              const isSelected = m.monthIndex === selectedMonthRow?.monthIndex;

              return (
                <button
                  key={m.month}
                  type="button"
                  onMouseEnter={() => setHoveredMonthIdx(idx)}
                  onMouseLeave={() => setHoveredMonthIdx(null)}
                  onClick={() => onSelectMonth(m.monthIndex)}
                  className={`group flex flex-col items-center justify-end h-full gap-1.5 rounded-lg py-1 transition-colors cursor-pointer ${
                    isSelected ? 'bg-slate-100/80 dark:bg-slate-800/70' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="w-full flex items-end justify-center gap-0.5 h-32 px-0.5 sm:px-1">
                    <div
                      className="w-1.5 sm:w-2 rounded-t bg-slate-200 dark:bg-slate-700 transition-all"
                      style={{ height: `${Math.max(2, targetH)}%` }}
                    />
                    <div
                      className={`w-2 sm:w-2.5 rounded-t transition-all ${
                        m.actual2026 === 0
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : m.ach2026Pct >= 100
                          ? 'bg-emerald-600 dark:bg-emerald-400'
                          : isSelected
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : 'bg-slate-700 dark:bg-slate-300'
                      }`}
                      style={{ height: `${m.actual2026 > 0 ? Math.max(4, actualH) : 2}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-mono ${
                      isSelected
                        ? 'font-bold text-slate-900 dark:text-slate-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {m.month.slice(0, 3)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* People — Capaian SMT */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                <h2 className="text-base font-semibold font-display text-slate-900 dark:text-slate-100">
                  People · Capaian {data.smt.total} SMT
                </h2>
              </div>
              <button
                type="button"
                onClick={onGoToCommodity}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Detail Komoditas
              </button>
            </div>

            {/* 3-segment proportional bar */}
            <div className="mt-4 h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
              <div
                className="bg-emerald-600 h-full"
                style={{ width: `${data.smt.starPct}%` }}
                title={`Star: ${data.smt.star}`}
              />
              <div
                className="bg-amber-500 h-full"
                style={{ width: `${data.smt.averagePct}%` }}
                title={`Average: ${data.smt.average}`}
              />
              <div
                className="bg-rose-600 h-full"
                style={{ width: `${data.smt.poorPct}%` }}
                title={`Poor: ${data.smt.poor}`}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 divide-x divide-slate-100 dark:divide-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Star</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {data.smt.star}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {data.smt.starPct.toFixed(1)}%
                </div>
              </div>
              <div className="pl-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">Average</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  {data.smt.average}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {data.smt.averagePct.toFixed(1)}%
                </div>
              </div>
              <div className="pl-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">Poor</div>
                <div className="mt-1 text-xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-400">
                  {data.smt.poor}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {data.smt.poorPct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {data.smt.members.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowSmtList((prev) => !prev)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>
                  {showSmtList ? 'Tutup Daftar Pencapaian SMT' : `Lihat ${data.smt.members.length} Daftar SMT`}
                </span>
                {showSmtList ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Expandable SMT Leaderboard */}
      {showSmtList && data.smt.members.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-semibold font-display text-slate-900 dark:text-slate-100">
              Daftar Pencapaian Individu SMT
            </h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
              {(['ALL', 'STAR', 'AVERAGE', 'POOR'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSmtFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    smtFilter === cat
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {cat === 'ALL' ? 'Semua' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Nama SMT</th>
                  <th className="py-2.5 px-3 font-medium text-right">Sales</th>
                  <th className="py-2.5 px-3 font-medium text-right">Target</th>
                  <th className="py-2.5 px-3 font-medium text-right">Ach %</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Kategori</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredSmtMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {m.name}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {formatIDR(m.sales)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {formatIDR(m.target)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {m.achPct.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-semibold text-xs ${
                        m.category === 'STAR'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : m.category === 'AVERAGE'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {m.category}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
