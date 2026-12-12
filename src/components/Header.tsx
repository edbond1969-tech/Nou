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

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {activeTab !== 'main' && onGoBack && (
              <button
                id="nav-tab-back"
                type="button"
                onClick={onGoBack}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl transition-colors cursor-pointer shrink-0"
                title="Назад"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-700 flex items-center justify-center text-white shadow-sm shrink-0">
              <Boxes className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-slate-900 tracking-tight truncate">
                Управление оборудованием
              </h1>
            </div>
          </div>

          <div className="md:hidden flex items-center gap-1.5 text-[11px] font-semibold shrink-0">
            <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              {totalInStock} скл.
            </span>
            <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
              {totalIssued} выд.
            </span>
          </div>
        </div>
      </div>

      {/* Десктопная строка сводки */}
      <div className="hidden sm:block bg-slate-50 border-t border-slate-200/80 px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Позиций в каталоге:</span>
              <span className="font-semibold text-slate-900">
                {equipment.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">На складе (единиц):</span>
              <span className="font-semibold text-emerald-700">
                {totalInStock} шт.
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">На руках у сотрудников:</span>
              <span className="font-semibold text-amber-700">
                {totalIssued} шт.
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Сотрудников:</span>
              <span className="font-semibold text-slate-900">
                {employees.length} чел.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Десктопная навигация по вкладкам */}
      <div className="hidden md:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex items-center space-x-3 border-b border-transparent overflow-x-auto py-1">
          {activeTab !== 'main' && onGoBack && (
            <button
              id="nav-tab-back-desktop"
              type="button"
              onClick={onGoBack}
              className="inline-flex items-center gap-1 py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
              title="Перейти на предыдущий экран"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-600" />
              <span>Назад</span>
            </button>
          )}

          <button
            id="nav-tab-main"
            type="button"
            translate="no"
            onClick={() => setActiveTab('main')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer notranslate ${
              activeTab === 'main'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            Приём и выдача
          </button>

          <button
            id="nav-tab-equipment"
            type="button"
            onClick={() => setActiveTab('equipment')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'equipment'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <Package className="w-4 h-4" />
            Оборудование
            <span className="ml-1 px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded text-[11px]">
              {equipment.length}
            </span>
          </button>

          <button
            id="nav-tab-employees"
            type="button"
            onClick={() => setActiveTab('employees')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'employees'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <Users className="w-4 h-4" />
            Сотрудники
            <span className="ml-1 px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded text-[11px]">
              {employees.length}
            </span>
          </button>

          <button
            id="nav-tab-issued"
            type="button"
            onClick={() => setActiveTab('issued')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'issued'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            На руках
            <span className="ml-1 px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded text-[11px]">
              {issuedItems.length}
            </span>
          </button>

          <button
            id="nav-tab-history"
            type="button"
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <History className="w-4 h-4" />
            История
          </button>

          <button
            id="nav-tab-settings"
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <Settings className="w-4 h-4" />
            Настройки
          </button>
        </nav>
      </div>
    </header>
  );
}