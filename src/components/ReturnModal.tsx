import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CircleAlert,
  Package,
  RotateCcw,
  Square,
  SquareCheckBig,
  User,
} from 'lucide-react';
import {
  BatchReturnPayloadItem,
  Employee,
  IssuedItemTracking,
} from '../types';
import { Modal } from './ui/Modal';

interface ReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  issuedItems: IssuedItemTracking[];
  employees: Employee[];
  onBatchReturn: (items: BatchReturnPayloadItem[]) => void;
  preselectedItem: IssuedItemTracking | null;
  preselectedEmployeeName: string | null;
}

interface SelectionState {
  selected: boolean;
  quantity: number;
}

export function ReturnModal({
  isOpen,
  onClose,
  issuedItems,
  employees,
  onBatchReturn,
  preselectedItem,
  preselectedEmployeeName,
}: ReturnModalProps) {
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selection, setSelection] = useState<Record<string, SelectionState>>({});
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const employeeStats = useMemo(() => {
    const map = new Map<string, { count: number; totalQty: number }>();
    for (const item of issuedItems) {
      const cur = map.get(item.employeeName) || { count: 0, totalQty: 0 };
      map.set(item.employeeName, {
        count: cur.count + 1,
        totalQty: cur.totalQty + item.issuedQuantity,
      });
    }
    return map;
  }, [issuedItems]);

  const sortedEmployeeNames = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => set.add(e.name));
    issuedItems.forEach((it) => set.add(it.employeeName));
    return Array.from(set).sort((a, b) => {
      const hasA = employeeStats.has(a);
      const hasB = employeeStats.has(b);
      if (hasA && !hasB) return -1;
      if (!hasA && hasB) return 1;
      return a.localeCompare(b);
    });
  }, [employees, issuedItems, employeeStats]);

  useEffect(() => {
    if (!isOpen) return;
    let initialEmp = '';
    if (preselectedItem) {
      initialEmp = preselectedItem.employeeName;
    } else if (preselectedEmployeeName) {
      initialEmp = preselectedEmployeeName;
    } else if (sortedEmployeeNames.length > 0) {
      initialEmp =
        sortedEmployeeNames.find((name) => employeeStats.has(name)) ||
        sortedEmployeeNames[0] ||
        '';
    }
    setSelectedEmployee(initialEmp);
    setNote('');
    setError('');
  }, [isOpen, preselectedItem, preselectedEmployeeName, sortedEmployeeNames, employeeStats]);

  const employeeItems = useMemo(
    () =>
      selectedEmployee
        ? issuedItems.filter((it) => it.employeeName === selectedEmployee)
        : [],
    [issuedItems, selectedEmployee]
  );

  useEffect(() => {
    if (!isOpen) return;
    const init: Record<string, SelectionState> = {};
    for (const item of employeeItems) {
      const key = `${item.equipmentId}_${item.inventoryNumber}`;
      const matchPreselected =
        preselectedItem &&
        preselectedItem.inventoryNumber === item.inventoryNumber &&
        preselectedItem.employeeName === item.employeeName;
      init[key] = {
        selected: !!matchPreselected,
        quantity: item.issuedQuantity,
      };
    }
    setSelection(init);
    setError('');
  }, [selectedEmployee, employeeItems, preselectedItem, isOpen]);

  const toggleItem = (key: string, maxQty: number) => {
    setSelection((prev) => {
      const cur = prev[key] || { selected: false, quantity: maxQty };
      const nextSelected = !cur.selected;
      return {
        ...prev,
        [key]: {
          selected: nextSelected,
          quantity: nextSelected ? cur.quantity || maxQty : cur.quantity,
        },
      };
    });
    setError('');
  };

  const updateItemQty = (key: string, qty: number, maxQty: number) => {
    const clamped = Math.max(1, Math.min(maxQty, qty));
    setSelection((prev) => ({
      ...prev,
      [key]: { selected: true, quantity: clamped },
    }));
    setError('');
  };

  const selectAll = () => {
    const next: Record<string, SelectionState> = {};
    for (const item of employeeItems) {
      const key = `${item.equipmentId}_${item.inventoryNumber}`;
      next[key] = { selected: true, quantity: item.issuedQuantity };
    }
    setSelection(next);
    setError('');
  };

  const clearSelection = () => {
    const next: Record<string, SelectionState> = {};
    for (const item of employeeItems) {
      const key = `${item.equipmentId}_${item.inventoryNumber}`;
      next[key] = { selected: false, quantity: item.issuedQuantity };
    }
    setSelection(next);
    setError('');
  };

  const selectedItems = employeeItems.filter((item) => {
    const key = `${item.equipmentId}_${item.inventoryNumber}`;
    return selection[key]?.selected;
  });

  const selectedCount = selectedItems.length;
  const selectedTotalQty = selectedItems.reduce((sum, item) => {
    const key = `${item.equipmentId}_${item.inventoryNumber}`;
    return sum + (selection[key]?.quantity || 0);
  }, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) {
      setError('Пожалуйста, выберите сотрудника');
      return;
    }
    if (selectedItems.length === 0) {
      setError('Отметьте хотя бы одну позицию оборудования для возврата');
      return;
    }

    const payload: BatchReturnPayloadItem[] = selectedItems.map((item) => {
      const key = `${item.equipmentId}_${item.inventoryNumber}`;
      const sel = selection[key];
      const qty = Math.min(
        item.issuedQuantity,
        Math.max(1, sel?.quantity || 1)
      );
      return {
        equipmentId: item.equipmentId,
        employeeName: selectedEmployee,
        quantity: qty,
        note: note.trim(),
      };
    });

    onBatchReturn(payload);
    onClose();
  };

  const footer = (
    <>
      <div className="flex-1 text-xs text-left">
        {selectedCount > 0 ? (
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">
              Отмечено к возврату:
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-xs">
              {selectedCount} {selectedCount === 1 ? 'позиция' : 'позиций'} (
              {selectedTotalQty} шт.)
            </span>
          </div>
        ) : (
          <span className="text-slate-400">
            Позиции ещё не отмечены галочкой
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
      >
        Отмена
      </button>
      <button
        id="btn-confirm-batch-return"
        type="submit"
        form="return-form"
        disabled={selectedCount === 0}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Check className="w-4 h-4" />
        Принять на склад {selectedTotalQty > 0 ? `(${selectedTotalQty} шт.)` : ''}
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Приём оборудования от сотрудника"
      subtitle="Выберите сотрудника, проверьте числящиеся позиции и отметьте сдаваемое количество"
      icon={<RotateCcw className="w-5 h-5" />}
      footer={footer}
    >
      <form id="return-form" onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
            <CircleAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="employee-select-return"
              className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5"
            >
              <User className="w-4 h-4 text-blue-700" />
              1. Выберите сотрудника <span className="text-red-500">*</span>
            </label>
            <span className="text-[11px] text-slate-500 font-medium">
              {employeeStats.size} чел. с оборудованием
            </span>
          </div>

          <select
            id="employee-select-return"
            value={selectedEmployee}
            onChange={(e) => {
              setSelectedEmployee(e.target.value);
              setError('');
            }}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-hidden shadow-2xs"
          >
            <option value="" disabled>
              -- Выберите сотрудника из списка --
            </option>
            {sortedEmployeeNames.map((name) => {
              const stats = employeeStats.get(name);
              const emp = employees.find((e) => e.name === name);
              const pos = emp?.position ? ` (${emp.position})` : '';
              const label = stats
                ? `🟢 ${name}${pos} — на руках: ${stats.count} поз. (${stats.totalQty} шт.)`
                : `⚪ ${name}${pos} — (нет оборудования)`;
              return (
                <option key={name} value={name}>
                  {label}
                </option>
              );
            })}
          </select>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Package className="w-4 h-4 text-emerald-700" />
                2. Числится за сотрудником:
                {selectedEmployee && (
                  <span className="text-blue-900 font-bold ml-1">
                    {selectedEmployee}
                  </span>
                )}
              </label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Отметьте галочкой позиции, которые сдаются, и при необходимости
                скорректируйте количество
              </p>
            </div>
            {employeeItems.length > 0 && (
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  Выбрать всё ({employeeItems.length})
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  Снять выбор
                </button>
              </div>
            )}
          </div>

          {!selectedEmployee ? (
            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-slate-500">
              <User className="w-8 h-8 mx-auto text-slate-300 mb-1.5" />
              <p className="text-xs font-semibold text-slate-700">
                Сотрудник не выбран
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Выберите сотрудника в поле выше
              </p>
            </div>
          ) : employeeItems.length === 0 ? (
            <div className="p-8 text-center bg-emerald-50/50 border border-emerald-200 rounded-xl text-slate-600 space-y-1">
              <Check className="w-8 h-8 mx-auto text-emerald-600 mb-1" />
              <p className="text-xs font-bold text-slate-900">
                За сотрудником {selectedEmployee} оборудование не числится
              </p>
              <p className="text-[11px] text-slate-500">
                Все позиции возвращены на склад либо ещё не выдавались
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {employeeItems.map((item) => {
                const key = `${item.equipmentId}_${item.inventoryNumber}`;
                const state = selection[key] || {
                  selected: false,
                  quantity: item.issuedQuantity,
                };
                const isSelected = state.selected;

                return (
                  <div
                    key={key}
                    className={`p-3 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-emerald-50/70 border-emerald-300 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleItem(key, item.issuedQuantity)}
                        className="mt-0.5 text-emerald-600 focus:outline-hidden cursor-pointer shrink-0"
                        title={
                          isSelected ? 'Снять отметку' : 'Отметить к возврату'
                        }
                      >
                        {isSelected ? (
                          <SquareCheckBig className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400 hover:text-slate-600" />
                        )}
                      </button>

                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => toggleItem(key, item.issuedQuantity)}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-blue-900 text-xs tracking-wide bg-blue-100/80 px-2 py-0.5 rounded border border-blue-200">
                            {item.inventoryNumber}
                          </span>
                          <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                            {item.equipmentName}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          {item.model && <span>Модель: {item.model}</span>}
                          {item.serialNumber && (
                            <span className="font-mono">
                              S/N: {item.serialNumber}
                            </span>
                          )}
                          <span>
                            На руках:{' '}
                            <strong className="text-slate-700">
                              {item.issuedQuantity} шт.
                            </strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        {isSelected ? (
                          <div className="flex items-center gap-1.5 bg-white border border-emerald-200 rounded-lg px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateItemQty(
                                  key,
                                  state.quantity - 1,
                                  item.issuedQuantity
                                )
                              }
                              className="px-1.5 py-0.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={item.issuedQuantity}
                              value={state.quantity}
                              onChange={(e) =>
                                updateItemQty(
                                  key,
                                  Number(e.target.value) || 1,
                                  item.issuedQuantity
                                )
                              }
                              className="w-10 text-center text-xs font-bold text-slate-900 border-none focus:ring-0 outline-hidden"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateItemQty(
                                  key,
                                  state.quantity + 1,
                                  item.issuedQuantity
                                )
                              }
                              className="px-1.5 py-0.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleItem(key, item.issuedQuantity)}
                            className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-0.5 rounded border border-emerald-200 cursor-pointer transition-colors"
                          >
                            + Отметить
                          </button>
                        )}
                        {isSelected && state.quantity < item.issuedQuantity && (
                          <button
                            type="button"
                            onClick={() =>
                              updateItemQty(
                                key,
                                item.issuedQuantity,
                                item.issuedQuantity
                              )
                            }
                            className="text-[10px] font-semibold text-blue-700 hover:underline cursor-pointer"
                          >
                            Вернуть всё ({item.issuedQuantity})
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200">
          <label
            htmlFor="return-general-note"
            className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            Примечание к приёмке (состояние оборудования, комплектность)
          </label>
          <input
            id="return-general-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Например: Оборудование проверено, исправно, кабели и чехол на месте"
            className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 outline-hidden"
          />
        </div>
      </form>
    </Modal>
  );
}
