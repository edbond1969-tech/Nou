import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { BatchIssuePayloadItem, Employee, Equipment } from '../types';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { Modal } from './ui/Modal';
import { SearchInput } from './ui/SearchInput';

interface IssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  equipment: Equipment[];
  employees: Employee[];
  onBatchIssue: (items: BatchIssuePayloadItem[]) => void;
  onOpenAddEmployee: () => void;
  preselectedEmployeeId?: number | null;
  preselectedEquipmentId?: number | null;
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

export function IssueModal({
  isOpen,
  onClose,
  equipment,
  employees,
  onBatchIssue,
  onOpenAddEmployee,
  preselectedEmployeeId,
  preselectedEquipmentId,
}: IssueModalProps) {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | ''>('');
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [showCartDetails, setShowCartDetails] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const issuableEquipment = useMemo(
    () =>
      equipment.filter(
        (item) =>
          item.quantity > 0 &&
          item.status !== 'maintenance' &&
          item.status !== 'written_off'
      ),
    [equipment]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSearch('');
    setShowCartDetails(false);
    setShowConfirm(false);

    if (preselectedEmployeeId) {
      setSelectedEmployeeId(preselectedEmployeeId);
    }

    if (preselectedEquipmentId) {
      const target = issuableEquipment.find(
        (e) => e.id === preselectedEquipmentId
      );
      if (target) {
        setQuantities({ [target.id]: 1 });
      }
    } else {
      setQuantities({});
    }
  }, [isOpen, preselectedEmployeeId, preselectedEquipmentId, issuableEquipment]);

  const q = normalize(search);

  const filteredEquipment = useMemo(() => {
    const list = issuableEquipment.filter((item) => {
      if (!q) return true;
      const haystack = [
        item.inventoryNumber,
        item.name,
        item.model,
        item.serialNumber,
      ]
        .map(normalize)
        .join(' ');
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      const aSelected = (quantities[a.id] || 0) > 0 ? 1 : 0;
      const bSelected = (quantities[b.id] || 0) > 0 ? 1 : 0;
      if (preselectedEquipmentId) {
        if (a.id === preselectedEquipmentId && b.id !== preselectedEquipmentId)
          return -1;
        if (b.id === preselectedEquipmentId && a.id !== preselectedEquipmentId)
          return 1;
      }
      return bSelected - aSelected;
    });
  }, [issuableEquipment, q, quantities, preselectedEquipmentId]);

  const selectedEmployee = employees.find(
    (e) => e.id === Number(selectedEmployeeId)
  );

  const setItemQty = (item: Equipment, nextQty: number) => {
    setError('');
    setQuantities((prev) => {
      const clamped = Math.max(0, Math.min(item.quantity, nextQty));
      if (clamped === 0) {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      }
      return { ...prev, [item.id]: clamped };
    });
  };

  const cartItems = useMemo(
    () =>
      issuableEquipment
        .filter((e) => (quantities[e.id] || 0) > 0)
        .map((e) => ({ ...e, issueQty: quantities[e.id] })),
    [issuableEquipment, quantities]
  );

  const totalUnits = cartItems.reduce((sum, item) => sum + item.issueQty, 0);

  const handleRequestIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) {
      setError('Пожалуйста, выберите сотрудника');
      return;
    }
    if (cartItems.length === 0) {
      setError('Нажмите «+ Выдать» хотя бы у одной позиции');
      return;
    }
    setError('');
    setShowConfirm(true);
  };

  const handleConfirmIssue = () => {
    if (!selectedEmployee) return;

    const payload: BatchIssuePayloadItem[] = cartItems.map((item) => ({
      equipmentId: item.id,
      employeeName: selectedEmployee.name,
      quantity: item.issueQty,
      note: '',
    }));

    onBatchIssue(payload);
    setShowConfirm(false);
    setQuantities({});
    setSearch('');
    setError('');
    onClose();
  };

  const footer = (
    <div className="w-full space-y-2.5">
      {cartItems.length > 0 && showCartDetails && (
        <div className="max-h-32 overflow-y-auto space-y-1.5 bg-white p-2.5 rounded-xl border border-blue-200">
          <div className="flex items-center justify-between text-[11px] font-semibold text-blue-900 pb-1 border-b border-slate-100">
            <span>К выдаче ({cartItems.length} поз.):</span>
            <button
              type="button"
              onClick={() => setQuantities({})}
              className="text-red-600 hover:underline cursor-pointer"
            >
              Очистить всё
            </button>
          </div>
          {cartItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <span className="truncate text-slate-700">
                <strong className="text-blue-900 mr-1">
                  {item.inventoryNumber}
                </strong>
                {item.name}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-slate-900">
                  {item.issueQty} {item.unit}
                </span>
                <button
                  type="button"
                  onClick={() => setItemQty(item, 0)}
                  className="text-red-400 hover:text-red-600 cursor-pointer"
                  aria-label="Убрать"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        {cartItems.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowCartDetails((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer"
          >
            <span>
              Выбрано: {cartItems.length} поз. ({totalUnits} шт.)
            </span>
            {showCartDetails ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
          >
            Отмена
          </button>
        )}

        <button
          type="submit"
          form="issue-form"
          disabled={!selectedEmployeeId || cartItems.length === 0}
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Выдать {totalUnits > 0 ? `(${totalUnits} шт.)` : ''}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Выдача оборудования"
        subtitle="Выберите сотрудника и добавьте позиции со склада"
        icon={<ArrowRightLeft className="w-5 h-5" />}
        footer={footer}
      >
        <form
          id="issue-form"
          onSubmit={handleRequestIssue}
          className="space-y-4"
        >
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Выбор сотрудника */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="select-employee"
                className="text-xs font-bold text-slate-700 uppercase tracking-wider"
              >
                1. Кому выдать <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={onOpenAddEmployee}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline cursor-pointer inline-flex items-center gap-1"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Новый сотрудник
              </button>
            </div>

            <select
              id="select-employee"
              value={selectedEmployeeId}
              onChange={(e) => {
                setSelectedEmployeeId(
                  e.target.value ? Number(e.target.value) : ''
                );
                setError('');
              }}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-blue-600 focus:bg-white outline-hidden"
            >
              <option value="">-- Выберите сотрудника --</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} — {emp.position || 'сотрудник'}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Список оборудования */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                2. Оборудование со склада ({issuableEquipment.length})
              </label>
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Поиск по инв. №, названию, модели или S/N..."
              icon={Search}
            />

            <div className="border border-slate-200 rounded-xl max-h-72 overflow-y-auto divide-y divide-slate-100 bg-slate-50/40">
              {filteredEquipment.length === 0 ? (
                <div className="p-5 text-center text-xs text-slate-500">
                  {issuableEquipment.length === 0
                    ? 'На складе нет доступного к выдаче оборудования'
                    : 'Ничего не найдено по запросу'}
                </div>
              ) : (
                filteredEquipment.map((item) => {
                  const qtyInCart = quantities[item.id] || 0;
                  const isAdded = qtyInCart > 0;

                  return (
                    <div
                      key={item.id}
                      className={`p-3 transition-colors flex items-center justify-between gap-3 ${
                        isAdded
                          ? 'bg-blue-50/80 border-l-4 border-blue-700'
                          : 'hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-blue-900 text-xs bg-blue-100/80 px-2 py-0.5 rounded shrink-0">
                            {item.inventoryNumber}
                          </span>
                          <span className="font-semibold text-slate-900 text-sm break-words">
                            {item.name}
                          </span>
                          {item.isConsumable && (
                            <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                              Расходник
                            </span>
                          )}
                        </div>
                        {(item.model || item.serialNumber) && (
                          <div className="text-[11px] text-slate-500 mt-1 truncate">
                            {item.model}
                            {item.model && item.serialNumber ? ' • ' : ''}
                            {item.serialNumber ? `S/N: ${item.serialNumber}` : ''}
                          </div>
                        )}
                        <div className="mt-1">
                          <span className="inline-block text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 rounded">
                            На складе: {item.quantity} {item.unit}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {!isAdded ? (
                          <button
                            type="button"
                            onClick={() => setItemQty(item, 1)}
                            className="inline-flex items-center gap-1 px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-2xs transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Выдать
                          </button>
                        ) : (
                          <div className="flex items-center bg-blue-700 text-white rounded-xl overflow-hidden shadow-xs">
                            <button
                              type="button"
                              onClick={() => setItemQty(item, qtyInCart - 1)}
                              className="px-2.5 py-2 hover:bg-blue-800 transition-colors cursor-pointer"
                              aria-label="Уменьшить"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold min-w-[2rem] text-center">
                              {qtyInCart}
                            </span>
                            <button
                              type="button"
                              onClick={() => setItemQty(item, qtyInCart + 1)}
                              disabled={qtyInCart >= item.quantity}
                              className="px-2.5 py-2 hover:bg-blue-800 disabled:opacity-40 transition-colors cursor-pointer"
                              aria-label="Увеличить"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirmIssue}
        title="Подтвердить выдачу оборудования?"
        description={
          <div className="text-left space-y-2 mt-2">
            {selectedEmployee && (
              <div className="text-xs text-slate-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5">
                Сотрудник:{' '}
                <strong className="text-blue-900">
                  {selectedEmployee.name}
                </strong>
              </div>
            )}
            <div className="max-h-40 overflow-y-auto space-y-1 bg-slate-50 border border-slate-200 rounded-lg p-2">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs text-slate-700"
                >
                  <span className="truncate">
                    <strong className="text-blue-900 mr-1">
                      {item.inventoryNumber}
                    </strong>
                    {item.name}
                  </span>
                  <span className="font-bold text-slate-900 shrink-0">
                    {item.issueQty} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
        icon={<ArrowRightLeft className="w-6 h-6" />}
        confirmText={`Выдать (${totalUnits} шт.)`}
        cancelText="Отмена"
        variant="primary"
      />
    </>
  );
}