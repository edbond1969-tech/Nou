import React, { useMemo, useState } from 'react';
import {
  CircleCheck,
  Clock,
  Package,
  Pen,
  RotateCcw,
  Search,
  User,
} from 'lucide-react';
import {
  BatchReturnPayloadItem,
  Employee,
  Equipment,
  IssuedItemTracking,
} from '../types';
import { getDaysOnHand } from '../utils/storage';
import { SearchInput } from './ui/SearchInput';

interface IssuedEquipmentViewProps {
  equipment: Equipment[];
  employees: Employee[];
  issuedItems: IssuedItemTracking[];
  onOpenReturnModal: (item?: IssuedItemTracking) => void;
  onQuickReturnAllForEmployee?: (items: BatchReturnPayloadItem[]) => void;
  onEditEquipment?: (item: Equipment) => void;
}

const normalize = (val?: string) =>
  typeof val !== 'string'
    ? ''
    : val
        .normalize('NFC')
        .replace(
          /[\u00A0\u1680\u2000-\u200A\u200B\u202F\u205F\u3000\uFEFF\u200E\u200F]/g,
          ' '
        )
        .replace(/\s+/g, ' ')
        .toLowerCase()
        .trim();

export function IssuedEquipmentView({
  equipment,
  employees,
  issuedItems,
  onOpenReturnModal,
  onQuickReturnAllForEmployee,
  onEditEquipment,
}: IssuedEquipmentViewProps) {
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [search, setSearch] = useState('');

  const employeesWithIssued = useMemo(() => {
    const map = new Map<string, { count: number; totalQty: number }>();
    for (const item of issuedItems) {
      const cur = map.get(item.employeeName) || { count: 0, totalQty: 0 };
      map.set(item.employeeName, {
        count: cur.count + 1,
        totalQty: cur.totalQty + item.issuedQuantity,
      });
    }
    return Array.from(map.entries())
      .map(([name, info]) => {
        const emp = employees.find((e) => e.name === name);
        return {
          name,
          position: emp?.position || '',
          count: info.count,
          totalQty: info.totalQty,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [issuedItems, employees]);

  const q = normalize(search);

  const filtered = issuedItems.filter((item) => {
    const empMatch =
      !selectedEmployee || item.employeeName === selectedEmployee;
    const haystack = [
      item.equipmentName,
      item.inventoryNumber,
      item.model,
      item.serialNumber,
    ]
      .map(normalize)
      .join(' ');
    const queryMatch = !q || haystack.includes(q);
    return empMatch && queryMatch;
  });

  const resetFilters = () => {
    setSelectedEmployee('');
    setSearch('');
  };

  const totalUnits = filtered.reduce((s, it) => s + it.issuedQuantity, 0);
  const hasFilters = !!(selectedEmployee || search);

  const handleReturnAllFiltered = () => {
    if (!onQuickReturnAllForEmployee || filtered.length === 0) return;
    onQuickReturnAllForEmployee(
      filtered.map((item) => ({
        equipmentId: item.equipmentId,
        employeeName: item.employeeName,
        quantity: item.issuedQuantity,
        note: 'Быстрая приёмка всех позиций',
        condition: 'ok',
      }))
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Выданное оборудование
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Просмотр и поиск выданного инструмента и техники по сотрудникам и
            срокам на руках
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2 py-1 rounded-full bg-indigo-100 text-indigo-800 font-semibold">
            {filtered.length} поз.
          </span>
          <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-900 font-semibold">
            {totalUnits} шт. на руках
          </span>
          {selectedEmployee &&
            filtered.length > 0 &&
            onQuickReturnAllForEmployee && (
              <button
                type="button"
                onClick={handleReturnAllFiltered}
                className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-full shadow-2xs transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Принять всё ({totalUnits})
              </button>
            )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="issued-employee-select"
              className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1"
            >
              Сотрудник
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <select
                id="issued-employee-select"
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden font-medium text-slate-900"
              >
                <option value="">
                  Все сотрудники ({employeesWithIssued.length})
                </option>
                {employeesWithIssued.map((emp) => (
                  <option key={emp.name} value={emp.name}>
                    {emp.name}
                    {emp.position ? ` — ${emp.position}` : ''} • {emp.totalQty}{' '}
                    шт.
                  </option>
                ))}
              </select>
            </div>
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Инв. №, наименование, модель..."
            icon={Package}
            label="Поиск по наименованию"
          />
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span>
              Найдено:{' '}
              <strong className="text-slate-800">{filtered.length}</strong>{' '}
              позиций
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-blue-700 hover:text-blue-900 font-medium hover:underline cursor-pointer"
            >
              Сбросить фильтры
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {issuedItems.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <CircleCheck className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
            <p className="text-sm font-semibold text-slate-800">
              Все приборы на складе
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Сейчас ни за кем не числится выданного оборудования
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Search className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p className="text-sm text-slate-600 font-medium">
              Ничего не найдено
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Попробуйте изменить условия поиска
            </p>
          </div>
        ) : (
          <>
            {/* Mobile List */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((item, idx) => {
                const eq = equipment.find(
                  (e) =>
                    e.inventoryNumber === item.inventoryNumber ||
                    e.id === item.equipmentId
                );
                const days = getDaysOnHand(item.lastIssuedDate);

                return (
                  <div key={idx} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-blue-900 tracking-wide text-xs bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                        {item.inventoryNumber}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            days >= 14
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {days} дн.
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                          {item.issuedQuantity} шт.
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-slate-900 text-sm">
                        {item.equipmentName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.model || 'Модель не указана'}
                        {item.serialNumber ? ` • S/N: ${item.serialNumber}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                      <div>
                        <span className="text-slate-400">У сотрудника: </span>
                        <span className="font-semibold text-slate-800">
                          {item.employeeName}
                        </span>
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        {item.lastIssuedDate}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {eq && onEditEquipment && (
                        <button
                          type="button"
                          onClick={() => onEditEquipment(eq)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          <Pen className="w-3.5 h-3.5" />
                          Карточка
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenReturnModal(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer shadow-xs"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Принять / Передать
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Инв. номер</th>
                    <th className="py-3 px-4">Оборудование / Модель</th>
                    <th className="py-3 px-4">Сотрудник</th>
                    <th className="py-3 px-4">Кол-во</th>
                    <th className="py-3 px-4">На руках</th>
                    <th className="py-3 px-4 text-right">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((item, idx) => {
                    const eq = equipment.find(
                      (e) =>
                        e.inventoryNumber === item.inventoryNumber ||
                        e.id === item.equipmentId
                    );
                    const days = getDaysOnHand(item.lastIssuedDate);

                    return (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <span className="font-bold text-blue-900 tracking-wide text-xs bg-blue-50 border border-blue-200 px-2 py-1 rounded">
                            {item.inventoryNumber}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 text-sm">
                            {item.equipmentName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.model || 'Модель не указана'}
                            {item.serialNumber
                              ? ` • S/N: ${item.serialNumber}`
                              : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">
                            {item.employeeName}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                            {item.issuedQuantity} шт.
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                days >= 14
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              <Clock className="w-3 h-3" />
                              {days} дн.
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {item.lastIssuedDate.split(' ')[0]}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {eq && onEditEquipment && (
                              <button
                                type="button"
                                onClick={() => onEditEquipment(eq)}
                                className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                title="Редактировать карточку"
                              >
                                <Pen className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenReturnModal(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg border border-emerald-300 text-xs transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Принять / Передать
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}