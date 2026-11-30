import { Phone, Star, Users } from 'lucide-react';
import { MainTab } from '../engine/scenarios';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const tabs: { id: MainTab; label: string; Icon: typeof Phone }[] = [
    { id: 'telefon', label: 'Telefon', Icon: Phone },
    { id: 'elaqeler', label: 'Əlaqələr', Icon: Users },
    { id: 'sevimliler', label: 'Sevimlilər', Icon: Star },
  ];

  return (
    <nav
      aria-label="Əsas naviqasiya"
      className="w-full bg-[#161718] border-t border-white/10 safe-bottom shrink-0 z-20"
    >
      <div className="max-w-[480px] mx-auto grid grid-cols-3 h-[64px]">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38b85b] ${
                isActive ? 'text-[#38b85b]' : 'text-[#8e9196] hover:text-white/80'
              }`}
            >
              <Icon
                className={`w-6 h-6 ${isActive ? 'fill-current/15 stroke-[2.3]' : 'stroke-[2]'}`}
                aria-hidden="true"
              />
              <span className="text-[12px] font-semibold tracking-tight leading-none whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
