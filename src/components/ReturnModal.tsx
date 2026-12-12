import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CircleAlert,
  Clock,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Square,
  SquareCheckBig,
  X,
} from 'lucide-react';
import {
  BatchReturnPayloadItem,
  Employee,
  IssuedItemTracking,
  TransferPayload,
} from '../types';
import { getDaysOnHand } from '../utils/storage';
import { Modal } from './ui/Modal';
import { SearchInput } from './ui/SearchInput';

interface ReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  issuedItems: IssuedItemTracking[];
  employees: Employee[];
  onBatchReturn: (items: BatchReturnPayloadItem[]) => void;
  onTransferItem?: (payload: TransferPayload) => void;
  preselectedItem: IssuedItemTracking | null;
  preselectedEmployeeName: string | null;
}

interface SelectionState {
  selected: boolean;
  quantity: number;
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

export function ReturnModal({
  isOpen,
  onClose,
  issuedItems,
  employees,
  onBatchReturn,
  onTransferItem,
  preselectedItem,
  preselectedEmployeeName,
}: ReturnModalProps) {
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<Record<string, SelectionState>>({});
  const [error, setError] = useState('');

  // Мини-панель прямой передачи коллеге
  const [transferTargetItem, setTransferTargetItem] =
    useState<IssuedItemTracking | null>(null);
  const [transferToEmployee, setTransferToEmployee] = useState('');
  const [transferQty, setTransferQty] = useState(1);

  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    setError('');
    setTransferTargetItem(null);

    let initialEmp = '';
    if (preselectedItem) {
      initialEmp = preselectedItem.employeeName;
    } else if (preselectedEmployeeName) {
      initialEmp = preselectedEmployeeName;
    }
    setSelectedEmployee(initialEmp);

    const init: Record<string, SelectionState> = {};
    for (const item of issuedItems) {
      const key = `${item.employeeName}::${item.equipmentId}_${item.inventoryNumber}`;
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
  }, [isOpen, preselectedItem, preselectedEmployeeName, issuedItems]);

  const q = normalize(search);

  const visibleItems = useMemo(() => {
    return issuedItems.filter((item) => {
      if (selectedEmployee && item.employeeName !== selectedEmployee) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.inventoryNumber,
        item.equipmentName,
        item.model,
        item.serialNumber,
        item.employeeName,
      ]
        .map(normalize)
        .join(' ');
      return haystack.includes(q);
    });
  }, [issuedItems, selectedEmployee, q]);

  const getKey = (item: IssuedItemTracking) =>
    `${item.employeeName}::${item.equipmentId}_${item.inventoryNumber}`;

  const toggleItem = (item: IssuedItemTracking) => {
    const key = getKey(item);
    setSelection((prev) => {
      const cur = prev[key] || {
        selected: false,
        quantity: item.issuedQuantity,
      };
      return {
        ...prev,
        [key]: {
          ...cur,
          selected: !cur.selected,
          quantity: cur.quantity || item.issuedQuantity,
        },
      };
    });
    setError('');
  };

  const updateItemQty = (item: IssuedItemTracking, qty: number) => {
    const key = getKey(item);
    const clamped = Math.max(1, Math.min(item.issuedQuantity, qty));
    setSelection((prev) => ({
      ...prev,
      [key]: {
        selected: true,
        quantity: clamped,
      },
    }));
    setError('');
  };

  const selectAllVisible = () => {
    setSelection((prev) => {
      const next = { ...prev };
      for (const item of visibleItems) {
        const key = getKey(item);
        next[key] = {
          selected: true,
          quantity: item.issuedQuantity,
        };
      }
      return next;
    });
    setError('');
  };

  const clearSelection = () => {
    setSelection((prev) => {
      const next = { ...prev };
      for (const item of visibleItems) {
        const key = getKey(item);
        if (next[key]) {
          next[key] = { ...next[key], selected: false };
        }
      }
      return next;
    });
  };

  const selectedItems = issuedItems.filter((item) => {
    const key = getKey(item);
    return selection[key]?.selected;
  });

  const selectedCount = selectedItems.length;
  const selectedTotalQty = selectedItems.reduce((sum, item) => {
    const key = getKey(item);
    return sum + (selection[key]?.quantity || 0);
  }, 0);

  const handleReturnAllOneClick = () => {
    if (visibleItems.length === 0) return;
    const payload: BatchReturnPayloadItem[] = visibleItems.map((item) => {
      const key = getKey(item);
      const state = selection[key];
      return {
        equipmentId: item.equipmentId,
        employeeName: item.employeeName,
        quantity: state?.quantity || item.issuedQuantity,
        note: '',
        condition: 'ok',
      };
    });
    onBatchReturn(payload);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      setError('Отметьте хотя бы одну позицию для приёмки');
      return;
    }

    const payload: BatchReturnPayloadItem[] = selectedItems.map((item) => {
      const key = getKey(item);
      const sel = selection[key];
      const qty = Math.min(
        item.issuedQuantity,
        Math.max(1, sel?.quantity || 1)
      );
      return {
        equipmentId: item.equipmentId,
        employeeName: item.employeeName,
        quantity: qty,
        note: '',
        condition: 'ok',
      };
    });

    onBatchReturn(payload);
    onClose();
  };

  const openTransferPanel = (item: IssuedItemTracking) => {
    setTransferTargetItem(item);
    const other = employees.find((e) => e.name !== item.employeeName);
    setTransferToEmployee(other?.name || '');
    setTransferQty(item.issuedQuantity);
  };

  const confirmTransfer = () => {
    if (!transferTargetItem || !transferToEmployee || !onTransferItem) return;
    onTransferItem({
      equipmentId: transferTargetItem.equipmentId,
      fromEmployeeName: transferTargetItem.employeeName,
      toEmployeeName: transferToEmployee,
      quantity: Math.min(
        transferTargetItem.issuedQuantity,
        Math.max(1, transferQty)
      ),
    });
    setTransferTargetItem(null);
    if (issuedItems.length <= 1) {
      onClose();
    }
  };

  const footer = (
    <div className="w-full flex flex-wrap items-center justify-between gap-2">
      <div className="text-xs">
        {selectedCount > 0 ? (
          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold">
            Выбрано: {selectedCount} поз. ({selectedTotalQty} шт.)
          </span>
        ) : (
          <span className="text-slate-400">Отметьте позиции выше</span>
        )}
      </div>
      <div className="flex items-center gap-2 ml-auto">
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
        >
          Отмена
        </button>
        <button
          id="btn-confirm-batch-return"
          type="submit"
          form="return-form"
          disabled={selectedCount === 0}
          className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Принять на склад{' '}
          {selectedTotalQty > 0 ? `(${selectedTotalQty} шт.)` : ''}
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Приёмка оборудования"
      subtitle="Поиск по инв. номеру, названию или сотруднику"
      icon={<RotateCcw className="w-5 h-5" />}
      footer={footer}
    >
      <form id="return-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
            <CircleAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Сквозной поиск */}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Поиск по инв. №, названию или ФИО..."
          icon={Search}
        />

        {/* Фильтр только если открыто из карточки сотрудника */}
        {selectedEmployee && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">
            <span className="text-emerald-900 font-semibold truncate">
              Сотрудник: {selectedEmployee}
            </span>
            <button
              type="button"
              onClick={() => setSelectedEmployee('')}
              className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              Показать всех
            </button>
          </div>
        )}

        {/* Панель быстрых действий */}
        {visibleItems.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={selectAllVisible}
                className="text-[11px] font-bold text-slate-700 hover:bg-slate-200 bg-white border border-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                Отметить все ({visibleItems.length})
              </button>
              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg cursor-pointer"
                >
                  Сбросить
                </button>
              )}
            </div>

            {selectedEmployee && (
              <button
                type="button"
                onClick={handleReturnAllOneClick}
                className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg shadow-2xs transition-colors cursor-pointer"
              >
                Принять всё (
                {visibleItems.reduce((s, it) => s + it.issuedQuantity, 0)})
              </button>
            )}
          </div>
        )}

        {/* Мини-панель прямой передачи коллеге */}
        {transferTargetItem && onTransferItem && (
          <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                <ArrowLeftRight className="w-4 h-4 text-indigo-700" />
                Передача: {transferTargetItem.inventoryNumber}{' '}
                {transferTargetItem.equipmentName}
              </div>
              <button
                type="button"
                onClick={() => setTransferTargetItem(null)}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Отмена
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={transferToEmployee}
                onChange={(e) => setTransferToEmployee(e.target.value)}
                className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-indigo-200 rounded-lg font-medium text-slate-900 outline-hidden"
              >
                <option value="" disabled>
                  Кому передать...
                </option>
                {employees
                  .filter((e) => e.name !== transferTargetItem.employeeName)
                  .map((emp) => (
                    <option key={emp.id} value={emp.name}>
                      {emp.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={!transferToEmployee}
                onClick={confirmTransfer}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Передать ({transferQty} шт.)
              </button>
            </div>
          </div>
        )}

        {/* Список позиций */}
        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
          {issuedItems.length === 0 ? (
            <div className="p-8 text-center bg-emerald-50/50 border border-emerald-200 rounded-xl text-slate-600">
              <Check className="w-8 h-8 mx-auto text-emerald-600 mb-1" />
              <p className="text-xs font-bold text-slate-900">
                Все приборы находятся на складе
              </p>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-slate-500">
              <p className="text-xs font-semibold text-slate-700">
                Ничего не найдено
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Измените поисковый запрос
              </p>
            </div>
          ) : (
            visibleItems.map((item) => {
              const key = getKey(item);
              const state = selection[key] || {
                selected: false,
                quantity: item.issuedQuantity,
              };
              const isSelected = state.selected;
              const days = getDaysOnHand(item.lastIssuedDate);

              return (
                <div
                  key={key}
                  className={`p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-emerald-50/70 border-emerald-300 shadow-2xs'
                      : 'bg-white hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleItem(item)}
                      className="mt-0.5 text-emerald-600 focus:outline-hidden cursor-pointer shrink-0"
                    >
                      {isSelected ? (
                        <SquareCheckBig className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 hover:text-slate-600" />
                      )}
                    </button>

                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => toggleItem(item)}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-blue-900 text-xs bg-blue-100/80 px-2 py-0.5 rounded border border-blue-200">
                          {item.inventoryNumber}
                        </span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          {item.equipmentName}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-semibold text-slate-700">
                          {item.employeeName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${
                            days >= 14
                              ? 'bg-amber-100 text-amber-900 font-semibold'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          {days} дн.
                        </span>
                        <span>
                          Кол-во:{' '}
                          <strong className="text-slate-800">
                            {item.issuedQuantity} шт.
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {isSelected && item.issuedQuantity > 1 && (
                        <div className="flex items-center bg-white border border-emerald-300 rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              updateItemQty(item, state.quantity - 1)
                            }
                            className="px-2 py-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold text-slate-900">
                            {state.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateItemQty(item, state.quantity + 1)
                            }
                            className="px-2 py-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      {onTransferItem && employees.length > 1 && (
                        <button
                          type="button"
                          onClick={() => openTransferPanel(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors cursor-pointer"
                          title="Передать другому сотруднику напрямую"
                        >
                          <ArrowLeftRight className="w-3 h-3" />
                          Передать
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </form>
    </Modal>
  );
}