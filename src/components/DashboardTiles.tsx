import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowUpRight,
  CheckCircle2,
  ListChecks,
  RotateCcw,
  User,
} from 'lucide-react';
import { ActiveTab, IssuedItemTracking } from '../types';

interface DashboardTilesProps {
  issuedItems: IssuedItemTracking[];
  onOpenIssueModal: () => void;
  onOpenTransferInIssued: (item: IssuedItemTracking) => void;
  onQuickReturnItem?: (item: IssuedItemTracking) => void;
  onNavigateToTab: (tab: ActiveTab) => void;
}

export function DashboardTiles({
  issuedItems,
  onOpenIssueModal,
  onOpenTransferInIssued,
  onQuickReturnItem,
  onNavigateToTab,
}: DashboardTilesProps) {
  const [selectedEmployee, setSelectedEmployee] = useState('');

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
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, [issuedItems]);

  useEffect(() => {
    if (
      selectedEmployee &&
      !employeesWithIssued.some((e) => e.name === selectedEmployee)
    ) {
      setSelectedEmployee('');
    }
  }, [selectedEmployee, employeesWithIssued]);

  const filteredItems = useMemo(() => {
    if (!selectedEmployee) return issuedItems;
    return issuedItems.filter((item) => item.employeeName === selectedEmployee);
  }, [issuedItems, selectedEmployee]);

  const visibleItems = selectedEmployee
    ? filteredItems
    : filteredItems.slice(0, 5);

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
              Выбор сотрудника, позиций со склада и подтверждение выдачи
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
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/20 text-white">
                {issuedItems.length} поз. · {totalIssuedUnits} шт.
              </span>
              <ArrowUpRight className="w-5 h-5 text-emerald-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>
          <div className="mt-4 sm:mt-5">
            <h3 className="font-bold text-lg">На руках · Принять</h3>
            <p className="text-xs text-emerald-100/90 mt-1">
              Поиск по инв. номеру или ФИО, массовый возврат и передача коллеге
            </p>
          </div>
        </button>
      </div>

      {/* Мини-лента выданного оборудования */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Сейчас на руках</h3>
              <p className="text-[11px] text-slate-500">
                Быстрый возврат на склад или передача сотруднику
              </p>
            </div>
            {issuedItems.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateToTab('issued')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer shrink-0"
              >
                Все ({issuedItems.length}) →
              </button>
            )}
          </div>

          {issuedItems.length > 0 && (
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                aria-label="Фильтр по сотруднику"
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden font-medium text-slate-800"
              >
                <option value="">
                  Все сотрудники ({employeesWithIssued.length})
                </option>
                {employeesWithIssued.map((emp) => (
                  <option key={emp.name} value={emp.name}>
                    {emp.name} ({emp.count} поз. · {emp.units} шт.)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {issuedItems.length === 0 ? (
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
            {visibleItems.map((item, idx) => (
              <div
                key={`${item.equipmentId}-${item.employeeName}-${idx}`}
                className="p-3.5 sm:p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-blue-900 tracking-wide text-[11px] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                        {item.inventoryNumber}
                      </span>
                      <span className="font-semibold text-slate-900 text-sm truncate">
                        {item.equipmentName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {item.model || 'Модель не указана'}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                    {item.issuedQuantity} шт.
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-xs text-slate-600 truncate">
                    <span className="text-slate-400">У сотрудника: </span>
                    <span className="font-semibold text-slate-800">
                      {item.employeeName}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenTransferInIssued(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                      title="Передать коллеге или частичный возврат"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Передать
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onQuickReturnItem
                          ? onQuickReturnItem(item)
                          : onOpenTransferInIssued(item)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer shadow-2xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Принять
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}