import React, { useMemo } from 'react';
import {
  ArrowRightLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  ListChecks,
} from 'lucide-react';
import { ActiveTab, IssuedItemTracking } from '../types';

interface DashboardTilesProps {
  issuedItems: IssuedItemTracking[];
  onOpenIssueModal: () => void;
  onOpenEmployeeInIssued: (employeeName: string) => void;
  onNavigateToTab: (tab: ActiveTab) => void;
}

export function DashboardTiles({
  issuedItems,
  onOpenIssueModal,
  onOpenEmployeeInIssued,
  onNavigateToTab,
}: DashboardTilesProps) {
  const employeesWithIssued = useMemo(() => {
    const map = new Map<string, { count: number; units: number }>();
    for (const item of issuedItems) {
      const cur = map.get(item.employeeName) || { count: 0, units: 0 };
      map.set(item.employeeName, {
        count: cur.count + 1,
        units: cur.units + item.issuedQuantity,
      });
    }
    return Array.from(map.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.units - a.units || a.name.localeCompare(b.name, 'ru'));
  }, [issuedItems]);

  const totalIssuedUnits = issuedItems.reduce(
    (sum, item) => sum + item.issuedQuantity,
    0
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 2 основные операции */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <button
          id="tile-issue"
          type="button"
          onClick={onOpenIssueModal}
          className="group p-5 sm:p-6 bg-gradient-to-br from-blue-700 to-blue-800 text-white rounded-2xl shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between cursor-pointer border border-blue-600"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <ArrowRightLeft className="w-6 h-6 text-white" />
            </div>
            <ArrowUpRight className="w-5 h-5 text-blue-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <div className="mt-4 sm:mt-5">
            <h3 className="font-bold text-lg">Выдать оборудование</h3>
            <p className="text-xs text-blue-100/85 mt-1">
              Выбор сотрудника и позиций со склада
            </p>
          </div>
        </button>

        <button
          id="tile-issued"
          type="button"
          onClick={() => onNavigateToTab('issued')}
          className="group p-5 sm:p-6 bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-2xl shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between cursor-pointer border border-emerald-500"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <ListChecks className="w-6 h-6 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white tabular-nums">
                {issuedItems.length} поз. · {totalIssuedUnits} шт.
              </span>
              <ArrowUpRight className="w-5 h-5 text-emerald-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>
          <div className="mt-4 sm:mt-5">
            <h3 className="font-bold text-lg">На руках · Принять</h3>
            <p className="text-xs text-emerald-100/90 mt-1">
              Полный и частичный возврат, передача коллеге, PDF
            </p>
          </div>
        </button>
      </div>

      {/* Компактная сводка по сотрудникам — переход в раздел «На руках» */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              У кого сейчас на руках
            </h3>
            <p className="text-[11px] text-slate-500">
              Нажмите на сотрудника, чтобы принять или передать оборудование
            </p>
          </div>
          {employeesWithIssued.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateToTab('issued')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
            >
              Открыть всё →
            </button>
          )}
        </div>

        {employeesWithIssued.length === 0 ? (
          <div className="py-10 px-4 text-center">
            <CheckCircle2 className="w-9 h-9 mx-auto text-emerald-500 mb-2" />
            <p className="text-sm font-semibold text-slate-800">
              Всё оборудование на складе
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Нажмите «Выдать оборудование», чтобы оформить выдачу сотруднику
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {employeesWithIssued.map((emp) => (
              <button
                key={emp.name}
                type="button"
                onClick={() => onOpenEmployeeInIssued(emp.name)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {emp.name}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {emp.count} поз. · {emp.units} шт.
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}