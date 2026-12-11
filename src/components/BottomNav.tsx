import { Calendar, Settings, Sun, Trophy, Users } from 'lucide-react';
import type { ActiveTab } from '../types/task';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Sun }[] = [
  { id: 'today', label: 'Hôm nay', icon: Sun },
  { id: 'week', label: 'Tuần', icon: Calendar },
  { id: 'shared', label: 'Chung', icon: Users },
  { id: 'leaderboard', label: 'Hạng', icon: Trophy },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#ECEAF3] dark:border-[#2A2838] bg-white dark:bg-[#1E1D29] safe-bottom"
    >
      <div className="mx-auto grid max-w-[430px] grid-cols-5 px-1.5 pt-1.5 pb-2">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex h-[52px] flex-col items-center justify-center gap-[3px] text-[11px] transition-colors border-0 bg-transparent ${
                isActive
                  ? 'font-bold text-[#5B4FE0] dark:text-[#6A5CF5]'
                  : 'font-medium text-[#6B6880] dark:text-[#A3A0B8]'
              }`}
            >
              <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
