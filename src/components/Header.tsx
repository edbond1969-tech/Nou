import React from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Boxes,
  History,
  ListChecks,
  Package,
  Settings,
  Users,
} from 'lucide-react';
import { ActiveTab, Employee, Equipment, IssuedItemTracking } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  equipment: Equipment[];
  employees: Employee[];
  issuedItems: IssuedItemTracking[];
  onGoBack?: () => void;
}

export function Header({
  activeTab,
  setActiveTab,
  equipment,
  employees,
  issuedItems,
  onGoBack,
}: HeaderProps) {
  const totalInStock = equipment.reduce((sum, item) => sum + item.quantity, 0);
  const totalIssued = issuedItems.reduce(
    (sum, item) => sum + item.issuedQuantity,
    0
  );

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'main', label: 'Обзор', icon: ArrowRightLeft },
    { id: 'equipment', label: 'Оборудование', icon: Package, count: equipment.length },
    { id: 'employees', label: 'Сотрудники', icon: Users, count: employees.length },
    { id: 'issued', label: 'На руках', icon: ListChecks, count: issuedItems.length },
    { id: 'history', label: 'История', icon: History },
    { id: 'settings', label: 'Настройки', icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex min-h-[68px] items-center justify-between gap-3 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {activeTab !== 'main' && onGoBack && (
              <button
                id="nav-tab-back"
                type="button"
                onClick={onGoBack}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 md:hidden"
                title="Назад"
                aria-label="Назад"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-900/15">
              <Boxes className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">Nou</span>
                <span className="hidden text-xs font-medium text-slate-400 sm:inline">WORKSPACE</span>
              </div>
              <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
                Управление оборудованием
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/80 px-2.5 py-1.5 text-right">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-emerald-700/70">На складе</p>
              <p className="text-xs font-bold tabular-nums text-emerald-800 sm:text-sm">{totalInStock} <span className="font-medium">шт.</span></p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/80 px-2.5 py-1.5 text-right">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-amber-700/70">Выдано</p>
              <p className="text-xs font-bold tabular-nums text-amber-800 sm:text-sm">{totalIssued} <span className="font-medium">шт.</span></p>
            </div>
          </div>
        </div>

        <nav className="hidden items-center gap-1 overflow-x-auto pb-2.5 md:flex" aria-label="Основная навигация">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-900/15'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {typeof item.count === 'number' && (
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
