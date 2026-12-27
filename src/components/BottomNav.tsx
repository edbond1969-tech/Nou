import React from 'react';
import {
  ArrowRightLeft,
  ListChecks,
  Package,
  Settings,
  Users,
} from 'lucide-react';
import { ActiveTab } from '../types';

interface BottomNavProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  issuedCount: number;
}

export function BottomNav({
  activeTab,
  setActiveTab,
  issuedCount,
}: BottomNavProps) {
  const items: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'main', label: 'Обзор', icon: ArrowRightLeft },
    { id: 'issued', label: 'На руках', icon: ListChecks, badge: issuedCount },
    { id: 'equipment', label: 'Склад', icon: Package },
    { id: 'employees', label: 'Люди', icon: Users },
    { id: 'settings', label: 'Ещё', icon: Settings },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/90 shadow-[0_-8px_30px_rgba(15,23,42,0.07)] backdrop-blur-xl md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Мобильная навигация"
    >
      <div className="mx-auto grid h-16 max-w-xl grid-cols-5 gap-1 px-2 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'settings' && activeTab === 'history');

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 transition-all ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <span className="relative">
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : ''}`} />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className={`max-w-full truncate text-[10px] leading-none ${
                isActive ? 'font-bold' : 'font-medium'
              }`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
