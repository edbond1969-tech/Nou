import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CircleAlert,
  CircleCheck,
  FileDown,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  Square,
  SquareCheckBig,
  User,
} from 'lucide-react';
import {
  BatchReturnPayloadItem,
  Employee,
  Equipment,
  IssuedItemTracking,
  TransferPayload,
} from '../types';
import { exportEmployeeEquipmentPdf } from '../utils/pdfExport';
import { SearchInput } from './ui/SearchInput';

interface IssuedEquipmentViewProps {
  equipment: Equipment[];
  employees: Employee[];
  issuedItems: IssuedItemTracking[];
  onBatchReturn: (items: BatchReturnPayloadItem[]) => void;
  onTransferItem: (payload: TransferPayload) => void;
  onOpenReturnModal?: (item: IssuedItemTracking, initialQty?: number) => void;
  initialEmployeeFilter?: string | null;
  onClearInitialEmployeeFilter?: () => void;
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

const getItemKey = (item: IssuedItemTracking) =>
  `${item.employeeName}::${item.equipmentId}_${item.inventoryNumber}`;

export function IssuedEquipmentView({
  equipment,
  employees,
  issuedItems,
  onBatchReturn,
  onTransferItem,
  onOpenReturnModal,
  initialEmployeeFilter,
  onClearInitialEmployeeFilter,
}: IssuedEquipmentViewProps) {
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<Record<string, SelectionState>>({});
  const [transferTargetKey, setTransferTargetKey] = useState<string | null>(
    null
  );
  const [transferToEmployee, setTransferToEmployee] = useState('');
  const [transferQty, setTransferQty] = useState(1);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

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
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, [issuedItems, employees]);

  useEffect(() => {
    if (
      selectedEmployee &&
      !employeesWithIssued.some((e) => e.name === selectedEmployee)
    ) {
      setSelectedEmployee('');
    }
  }, [selectedEmployee, employeesWithIssued]);

  useEffect(() => {
    setSelection((prev) => {
      const next: Record<string, SelectionState> = {};
      for (const item of issuedItems) {
        const key = getItemKey(item);
        const existing = prev[key];
        if (existing?.selected) {
          next[key] = {
            selected: true,
            quantity: Math.min(item.issuedQuantity, Math.max(1, existing.quantity)),
          };
        }
      }
      return next;
    });
  }, [issuedItems]);

  useEffect(() => {
    if (!initialEmployeeFilter) return;
    setSelectedEmployee(initialEmployeeFilter);
    setSearch('');
    onClearInitialEmployeeFilter?.();
  }, [initialEmployeeFilter, onClearInitialEmployeeFilter]);

  const q = normalize(search);

  const filtered = useMemo(() => {
    return issuedItems.filter((item) => {
      const empMatch =
        !selectedEmployee || item.employeeName === selectedEmployee;
      const haystack = [
        item.equipmentName,
        item.inventoryNumber,
        item.model,
        item.serialNumber,
        item.employeeName,
      ]
        .map(normalize)
        .join(' ');
      const queryMatch = !q || haystack.includes(q);
      return empMatch && queryMatch;
    });
  }, [issuedItems, selectedEmployee, q]);

  const resetFilters = () => {
    setSelectedEmployee('');
    setSearch('');
  };

  const totalUnits = filtered.reduce((s, it) => s + it.issuedQuantity, 0);
  const hasFilters = !!(selectedEmployee || search);

  const toggleItem = (item: IssuedItemTracking) => {
    const key = getItemKey(item);
    setSelection((prev) => {
      const cur = prev[key];
      if (cur?.selected) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return {
        ...prev,
        [key]: {
          selected: true,
          quantity: item.issuedQuantity,
        },
      };
    });
  };

  const updateItemQty = (item: IssuedItemTracking, qty: number) => {
    const key = getItemKey(item);
    const clamped = Math.max(1, Math.min(item.issuedQuantity, qty));
    setSelection((prev) => ({
      ...prev,
      [key]: {
        selected: true,
        quantity: clamped,
      },
    }));
  };

  const selectAllVisible = () => {
    setSelection((prev) => {
      const next = { ...prev };
      for (const item of filtered) {
        const key = getItemKey(item);
        next[key] = {
          selected: true,
          quantity: prev[key]?.quantity || item.issuedQuantity,
        };
      }
      return next;
    });
  };

  const clearSelection = () => {
    setSelection({});
  };

  const selectedItems = issuedItems.filter((item) => {
    const key = getItemKey(item);
    return selection[key]?.selected;
  });

  const selectedCount = selectedItems.length;
  const selectedTotalQty = selectedItems.reduce((sum, item) => {
    const key = getItemKey(item);
    return sum + (selection[key]?.quantity || 0);
  }, 0);

  const handleReturnSelected = () => {
    if (selectedItems.length === 0) return;
    const payload: BatchReturnPayloadItem[] = selectedItems.map((item) => {
      const key = getItemKey(item);
      const sel = selection[key];
      return {
        equipmentId: item.equipmentId,
        employeeName: item.employeeName,
        quantity: Math.min(item.issuedQuantity, Math.max(1, sel?.quantity || 1)),
        note: '',
        condition: 'ok',
      };
    });
    onBatchReturn(payload);
    setSelection({});
  };

  const handleQuickReturnSingle = (item: IssuedItemTracking) => {
    if (item.issuedQuantity > 1 && onOpenReturnModal) {
      const sel = selection[getItemKey(item)];
      onOpenReturnModal(item, sel?.selected ? sel.quantity : undefined);
      return;
    }
    onBatchReturn([
      {
        equipmentId: item.equipmentId,
        employeeName: item.employeeName,
        quantity: item.issuedQuantity,
        note: 'Быстрая приёмка на склад',
        condition: 'ok',
      },
    ]);
  };

  const handleReturnAllFiltered = () => {
    if (filtered.length === 0) return;
    onBatchReturn(
      filtered.map((item) => ({
        equipmentId: item.equipmentId,
        employeeName: item.employeeName,
        quantity: item.issuedQuantity,
        note: 'Быстрая приёмка всех позиций',
        condition: 'ok',
      }))
    );
    setSelection({});
  };

  const openTransferPanel = (item: IssuedItemTracking) => {
    const key = getItemKey(item);
    if (transferTargetKey === key) {
      setTransferTargetKey(null);
      return;
    }
    setTransferTargetKey(key);
    const other = employees.find((e) => e.name !== item.employeeName);
    setTransferToEmployee(other?.name || '');
    setTransferQty(item.issuedQuantity);
  };

  const confirmTransfer = (item: IssuedItemTracking) => {
    if (!transferToEmployee) return;
    onTransferItem({
      equipmentId: item.equipmentId,
      fromEmployeeName: item.employeeName,
      toEmployeeName: transferToEmployee,
      quantity: Math.min(item.issuedQuantity, Math.max(1, transferQty)),
    });
    setTransferTargetKey(null);
  };

  const handleDownloadPdf = async () => {
    if (!selectedEmployee) {
      setPdfNotice('Выберите сотрудника из списка, чтобы сформировать PDF');
      return;
    }
    const emp: Employee = employees.find(
      (e) => e.name === selectedEmployee
    ) || {
      id: 0,
      name: selectedEmployee,
      position: '',
      department: '',
      phone: '',
      email: '',
    };
    const empItems = issuedItems.filter(
      (it) => it.employeeName === selectedEmployee
    );
    if (empItems.length === 0) {
      setPdfNotice('У выбранного сотрудника нет оборудования на руках');
      return;
    }

    setIsGeneratingPdf(true);
    setPdfNotice(null);
    try {
      await exportEmployeeEquipmentPdf(emp, empItems, equipment);
    } catch (err: unknown) {
      console.error(err);
      setPdfNotice(
        err instanceof Error ? err.message : 'Не удалось создать PDF'
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const renderTransferPanel = (item: IssuedItemTracking) => (
    <div className="mt-2.5 p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
          <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
          <span>Передача другому сотруднику</span>
        </div>
        <button
          type="button"
          onClick={() => setTransferTargetKey(null)}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          Отмена
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <select
          value={transferToEmployee}
          onChange={(e) => setTransferToEmployee(e.target.value)}
          className="flex-1 px-2.5 py-2 text-xs bg-white border border-indigo-200 rounded-lg font-medium text-slate-900 outline-hidden focus:ring-2 focus:ring-indigo-500"
        >
          <option value="" disabled>
            Кому передать...
          </option>
          {employees
            .filter((e) => e.name !== item.employeeName)
            .map((emp) => (
              <option key={emp.id} value={emp.name}>
                {emp.name}
                {emp.position ? ` — ${emp.position}` : ''}
              </option>
            ))}
        </select>

        {item.issuedQuantity > 1 && (
          <div className="flex items-center justify-between sm:justify-start bg-white border border-indigo-200 rounded-lg px-2 py-1 gap-2 shrink-0">
            <span className="text-[11px] text-slate-500">Кол-во:</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTransferQty((qVal) => Math.max(1, qVal - 1))}
                className="p-1 text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-xs font-bold text-slate-900 min-w-[1.5rem] text-center">
                {Math.min(item.issuedQuantity, transferQty)}
              </span>
              <button
                type="button"
                onClick={() =>
                  setTransferQty((qVal) =>
                    Math.min(item.issuedQuantity, qVal + 1)
                  )
                }
                className="p-1 text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={!transferToEmployee}
          onClick={() => confirmTransfer(item)}
          className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0"
        >
          Передать ({Math.min(item.issuedQuantity, transferQty)} шт.)
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            На руках и приёмка
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Отмечайте позиции для приёмки, передавайте коллегам или выгружайте
            PDF
          </p>
        </div>
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <span className="px-2 py-1 rounded-full bg-indigo-100 text-indigo-800 font-semibold">
            {filtered.length} поз.
          </span>
          <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-900 font-semibold">
            {totalUnits} шт. на руках
          </span>
          {issuedItems.length > 0 && selectedEmployee && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold rounded-full shadow-2xs transition-colors cursor-pointer"
              title="Скачать PDF со списком оборудования выбранного сотрудника"
            >
              <FileDown className="w-3.5 h-3.5" />
              {isGeneratingPdf ? 'Готовим PDF...' : 'Список PDF'}
            </button>
          )}
          {selectedEmployee && filtered.length > 0 && (
            <button
              type="button"
              onClick={handleReturnAllFiltered}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-full shadow-2xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Принять всё ({totalUnits})
            </button>
          )}
        </div>
      </div>

      {pdfNotice && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CircleAlert className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{pdfNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setPdfNotice(null)}
            className="font-semibold hover:underline cursor-pointer shrink-0"
          >
            Скрыть
          </button>
        </div>
      )}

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
                onChange={(e) => {
                  setSelectedEmployee(e.target.value);
                  setPdfNotice(null);
                }}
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
            placeholder="Инв. №, наименование, ФИО..."
            icon={Package}
            label="Поиск"
          />
        </div>

        {(hasFilters || filtered.length > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              {filtered.length > 0 && (
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="text-[11px] font-bold text-slate-700 hover:bg-slate-100 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                >
                  Отметить все ({filtered.length})
                </button>
              )}
              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg cursor-pointer"
                >
                  Снять выбор ({selectedCount})
                </button>
              )}
            </div>

            {hasFilters && (
              <div className="flex items-center gap-3 text-xs text-slate-500 ml-auto">
                <span>
                  Найдено:{' '}
                  <strong className="text-slate-800">{filtered.length}</strong>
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
              {filtered.map((item) => {
                const key = getItemKey(item);
                const sel = selection[key];
                const isSelected = !!sel?.selected;
                const isTransferOpen = transferTargetKey === key;

                return (
                  <div
                    key={key}
                    className={`p-4 space-y-2.5 transition-colors ${
                      isSelected ? 'bg-emerald-50/60' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleItem(item)}
                        aria-label={`Выбрать ${item.equipmentName}`}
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
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-blue-900 tracking-wide text-xs bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-lg">
                            {item.inventoryNumber}
                          </span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                            {item.issuedQuantity} шт.
                          </span>
                        </div>

                        <div className="mt-2">
                          <div className="font-semibold text-slate-900 text-sm">
                            {item.equipmentName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {item.model || 'Модель не указана'}
                            {item.serialNumber
                              ? ` • S/N: ${item.serialNumber}`
                              : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                      <div className="truncate pr-2">
                        <span className="text-slate-400">У сотрудника: </span>
                        <span className="font-semibold text-slate-800">
                          {item.employeeName}
                        </span>
                      </div>
                      <div className="text-slate-400 text-[11px] shrink-0">
                        {item.lastIssuedDate.split(' ')[0]}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      {isSelected && item.issuedQuantity > 1 ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-medium text-emerald-800">
                            Сдают:
                          </span>
                          <div className="flex items-center bg-white border border-emerald-300 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              disabled={sel.quantity <= 1}
                              onClick={() =>
                                updateItemQty(item, sel.quantity - 1)
                              }
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-bold text-slate-900 tabular-nums">
                              {sel.quantity} / {item.issuedQuantity}
                            </span>
                            <button
                              type="button"
                              disabled={sel.quantity >= item.issuedQuantity}
                              onClick={() =>
                                updateItemQty(item, sel.quantity + 1)
                              }
                              className="px-2 py-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span />
                      )}

                      <div className="flex items-center gap-1.5 ml-auto">
                        {employees.length > 1 && (
                          <button
                            type="button"
                            onClick={() => openTransferPanel(item)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                              isTransferOpen
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            Передать
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleQuickReturnSingle(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer shadow-xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Принять
                        </button>
                      </div>
                    </div>

                    {isTransferOpen && renderTransferPanel(item)}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3 w-10"></th>
                    <th className="py-3 px-4">Инв. номер</th>
                    <th className="py-3 px-4">Оборудование / Модель</th>
                    <th className="py-3 px-4">Сотрудник</th>
                    <th className="py-3 px-4">Кол-во</th>
                    <th className="py-3 px-4">Дата выдачи</th>
                    <th className="py-3 px-4 text-right">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((item) => {
                    const key = getItemKey(item);
                    const sel = selection[key];
                    const isSelected = !!sel?.selected;
                    const isTransferOpen = transferTargetKey === key;

                    return (
                      <React.Fragment key={key}>
                        <tr
                          className={`transition-colors ${
                            isSelected
                              ? 'bg-emerald-50/50'
                              : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => toggleItem(item)}
                              className="text-emerald-600 focus:outline-hidden cursor-pointer"
                            >
                              {isSelected ? (
                                <SquareCheckBig className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                              ) : (
                                <Square className="w-5 h-5 text-slate-400 hover:text-slate-600" />
                              )}
                            </button>
                          </td>
                          <td
                            className="py-3 px-4 cursor-pointer"
                            onClick={() => toggleItem(item)}
                          >
                            <span className="font-bold text-blue-900 tracking-wide text-xs bg-blue-50 border border-blue-200 px-2 py-1 rounded">
                              {item.inventoryNumber}
                            </span>
                          </td>
                          <td
                            className="py-3 px-4 cursor-pointer"
                            onClick={() => toggleItem(item)}
                          >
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
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                                {item.issuedQuantity} шт.
                              </span>
                              {isSelected && item.issuedQuantity > 1 && (
                                <div className="flex items-center bg-white border border-emerald-300 rounded-lg overflow-hidden">
                                  <button
                                    type="button"
                                    disabled={sel.quantity <= 1}
                                    onClick={() =>
                                      updateItemQty(item, sel.quantity - 1)
                                    }
                                    className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="px-1.5 text-xs font-bold text-slate-900 tabular-nums">
                                    {sel.quantity} / {item.issuedQuantity}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={sel.quantity >= item.issuedQuantity}
                                    onClick={() =>
                                      updateItemQty(item, sel.quantity + 1)
                                    }
                                    className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">
                            {item.lastIssuedDate.split(' ')[0]}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {employees.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => openTransferPanel(item)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                                    isTransferOpen
                                      ? 'bg-indigo-600 text-white border-indigo-600'
                                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                                  }`}
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" />
                                  Передать
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleQuickReturnSingle(item)}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Принять
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isTransferOpen && (
                          <tr>
                            <td colSpan={7} className="px-4 pb-3 bg-slate-50/50">
                              {renderTransferPanel(item)}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Плавающая панель подтверждения массовой приёмки */}
      {selectedCount > 0 && (
        <div className="sticky bottom-20 md:bottom-4 z-30">
          <div className="bg-slate-900 text-white rounded-2xl p-3.5 shadow-xl border border-slate-700 flex flex-wrap items-center justify-between gap-2.5">
            <div className="text-xs font-semibold">
              Выбрано:{' '}
              <span className="text-emerald-300 font-bold">
                {selectedCount} поз. ({selectedTotalQty} шт.)
              </span>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={clearSelection}
                className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Сбросить
              </button>
              <button
                id="btn-confirm-batch-return"
                type="button"
                onClick={handleReturnSelected}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Принять на склад ({selectedTotalQty} шт.)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}