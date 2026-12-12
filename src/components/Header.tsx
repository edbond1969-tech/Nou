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
  onOpenIssueModal?: () => void;
  onOpenReturnModal?: () => void;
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center text-white shadow-sm">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Управление оборудованием
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                Склад &amp; Учёт
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Выдача сотрудникам, приёмка, инвентаризация и экспорт отчётов
            </p>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border-t border-slate-200/80 px-4 sm:px-6 lg:px-8 py-2">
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex items-center space-x-1 sm:space-x-3 border-b border-transparent overflow-x-auto py-1">
          {activeTab !== 'main' && onGoBack && (
            <button
              id="nav-tab-back"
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
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer notranslate ${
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
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
            className={`flex items-center gap-2 py-2.5 px-3 border-b-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
