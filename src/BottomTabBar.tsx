import { LayoutDashboard, Box, Layers, MessageSquareShare, Code2 } from 'lucide-react';
import type { AppTab } from './TopNav';

interface BottomTabBarProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const TABS: Array<{ id: AppTab; label: string; Icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Ringkasan', Icon: LayoutDashboard },
  { id: 'office3d', label: 'Kantor 3D', Icon: Box },
  { id: 'commodity', label: 'Komoditas', Icon: Layers },
  { id: 'whatsapp', label: 'Laporan', Icon: MessageSquareShare },
  { id: 'gas', label: 'GAS', Icon: Code2 },
];

export function BottomTabBar({ activeTab, onChangeTab }: BottomTabBarProps) {
  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-5 h-14 items-center">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.25 : 1.75} />
              <span className={`text-[10px] tracking-tight whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
