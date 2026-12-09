import { BarChart3, Home, User } from 'lucide-react';
import { MainTab } from '../types/wingo';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const navItems: Array<{ id: MainTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'analysis', label: 'Analysis', icon: BarChart3 },
    { id: 'account', label: 'Account', icon: User },
  ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-purple-500/30 bg-[#0b0820]/95 backdrop-blur-xl"
    >
      <div className="mx-auto grid max-w-2xl lg:max-w-4xl grid-cols-3 items-center gap-1.5 px-2.5 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center rounded-xl py-1.5 px-2 min-h-[52px] transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-b from-[#9333ea] to-[#6d28d9] text-white shadow-[0_0_20px_rgba(139,92,246,0.55)]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={isActive ? 2.4 : 2} />
              <span className="mt-1 text-[11px] font-semibold tracking-tight leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
