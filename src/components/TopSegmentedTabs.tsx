import { BarChart3, TrendingUp } from 'lucide-react';
import { MainTab } from '../types/wingo';

interface TopSegmentedTabsProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

export function TopSegmentedTabs({ activeTab, onSelectTab }: TopSegmentedTabsProps) {
  const currentTop = activeTab === 'account' ? 'home' : activeTab;

  const tabs: Array<{ id: 'home' | 'analysis'; label: string; icon: typeof BarChart3 }> = [
    { id: 'home', label: 'Prediction', icon: BarChart3 },
    { id: 'analysis', label: 'Analysis', icon: TrendingUp },
  ];

  return (
    <div
      role="tablist"
      aria-label="Prediction views"
      className="grid grid-cols-2 items-center gap-1 rounded-full bg-[#130e2c]/95 border border-purple-500/30 p-1 shadow-[0_4px_20px_rgba(0,0,0,0.45)]"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentTop === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectTab(tab.id)}
            className={`flex items-center justify-center gap-2 rounded-full py-2.5 px-3 min-h-[42px] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              isActive
                ? 'bg-gradient-to-r from-[#8b5cf6] via-[#7c3aed] to-[#6d28d9] text-white shadow-[0_0_18px_rgba(139,92,246,0.55)]'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
