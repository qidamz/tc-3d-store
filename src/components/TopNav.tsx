import { RefreshCw, Moon, Sun } from 'lucide-react';

export type AppTab = 'overview' | 'office3d' | 'commodity' | 'whatsapp' | 'gas';

interface TopNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onRefresh: () => void;
  isLoading: boolean;
  isDark: boolean;
  onToggleDark: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'overview', label: 'Ringkasan' },
  { id: 'office3d', label: 'Kantor 3D' },
  { id: 'commodity', label: 'Komoditas' },
  { id: 'whatsapp', label: 'Laporan WA' },
  { id: 'gas', label: 'Script GAS' },
];

export function TopNav({
  activeTab,
  onChangeTab,
  onRefresh,
  isLoading,
  isDark,
  onToggleDark,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800">
      {/* Desktop 3-Zone Top Bar */}
      <div className="hidden lg:flex max-w-7xl mx-auto px-6 h-16 items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab('overview')}
          className="text-lg font-bold font-display tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 rounded-md"
        >
          Table &amp; Cabinet
        </button>

        {/* Zone 2: 5 Single-line Navigation Links */}
        <nav className="flex items-center gap-7" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600 rounded-md ${
                  active
                    ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-emerald-700 dark:bg-emerald-400 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Menyinkronkan...' : 'Sync Data'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Compact Top App Bar (48px) */}
      <div className="flex lg:hidden h-12 px-4 items-center justify-between gap-3">
        <span className="text-base font-bold font-display tracking-tight text-slate-900 dark:text-slate-100 truncate">
          Table &amp; Cabinet
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            aria-label="Sinkronkan data spreadsheet"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  );
}
