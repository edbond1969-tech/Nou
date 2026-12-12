import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  Minus,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { BatchIssuePayloadItem, Employee, Equipment } from '../types';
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

interface CartItem {
  equipmentId: number;
  inventoryNumber: string;
  name: string;
  model: string;
  quantity: number;
  unit: string;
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
  const [selectedEquipId, setSelectedEquipId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (preselectedEmployeeId) {
      setSelectedEmployeeId(preselectedEmployeeId);
    }
    if (preselectedEquipmentId) {
      setSelectedEquipId(preselectedEquipmentId);
    }
    setError('');
  }, [isOpen, preselectedEmployeeId, preselectedEquipmentId]);

  const q = normalize(search);
  const availableEquipment = equipment.filter((item) => {
    if (item.quantity <= 0) return false;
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

  const selectedEquip = equipment.find((e) => e.id === selectedEquipId);
  const selectedEmployee = employees.find(
    (e) => e.id === Number(selectedEmployeeId)
  );

  const handleAddToCart = () => {
    if (!selectedEquip) {
      setError('Пожалуйста, выберите оборудование');
      return;
    }
    if (quantity <= 0) {
      setError('Количество для выдачи должно быть больше 0');
      return;
    }
    if (quantity > selectedEquip.quantity) {
      setError(
        `Нельзя выдать больше текущего остатка (${selectedEquip.quantity} ${selectedEquip.unit})`
      );
      return;
    }
    if (cart.find((c) => c.equipmentId === selectedEquip.id)) {
      setError(
        `Позиция ${selectedEquip.inventoryNumber} уже в списке. Удалите её, чтобы изменить количество.`
      );
      return;
    }

    setCart((prev) => [
      ...prev,
      {
        equipmentId: selectedEquip.id,
        inventoryNumber: selectedEquip.inventoryNumber,
        name: selectedEquip.name,
        model: selectedEquip.model,
        quantity,
        unit: selectedEquip.unit,
      },
    ]);
    setSelectedEquipId(null);
    setQuantity(1);
    setSearch('');
    setError('');
  };

  const handleRemoveFromCart = (index: number) => {
    setCart((prev) => {
      const next = [...prev];
      next.splice(index, 1);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) {
      setError('Пожалуйста, выберите сотрудника');
      return;
    }
    if (cart.length === 0) {
      setError('Добавьте хотя бы одну позицию в список выдачи');
      return;
    }

    const payload: BatchIssuePayloadItem[] = cart.map((item) => ({
      equipmentId: item.equipmentId,
      employeeName: selectedEmployee.name,
      quantity: item.quantity,
      note: note.trim(),
    }));

    onBatchIssue(payload);
    onClose();
    setSelectedEmployeeId('');
    setSelectedEquipId(null);
    setQuantity(1);
    setNote('');
    setError('');
    setCart([]);
  };

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
      >
        Отмена
      </button>
      <button
        type="submit"
        form="issue-form"
        disabled={!selectedEmployeeId || cart.length === 0}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Check className="w-4 h-4" />
        Оформить выдачу ({cart.length})
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Выдача оборудования сотруднику"
      subtitle="Выберите сотрудника, позицию со склада и укажите количество"
      icon={<ArrowRightLeft className="w-5 h-5" />}
      footer={footer}
    >
      <form id="issue-form" onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="select-employee"
              className="text-xs font-semibold text-slate-700 uppercase tracking-wider"
            >
              1. Выберите сотрудника <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={onOpenAddEmployee}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Новый сотрудник
            </button>
          </div>
          <select
            id="select-employee"
            value={selectedEmployeeId}
            onChange={(e) => {
              setSelectedEmployeeId(e.target.value ? Number(e.target.value) : '');
              setError('');
            }}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:border-blue-600 focus:bg-white outline-hidden"
            required
          >
            <option value="">-- Выберите получателя --</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} — {emp.position} ({emp.department})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            2. Выберите оборудование со склада{' '}
            <span className="text-red-500">*</span>
          </label>
          <div className="mb-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Поиск по инв. номеру, названию, модели или s/n..."
              icon={Search}
            />
          </div>

          <div className="border border-slate-200 rounded-xl max-h-72 overflow-y-auto divide-y divide-slate-100 bg-slate-50/50">
            {availableEquipment.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                {equipment.filter((e) => e.quantity > 0).length === 0
                  ? 'На складе нет доступного оборудования'
                  : 'Ничего не найдено по поисковому запросу'}
              </div>
            ) : (
              availableEquipment.map((item) => {
                const isSelected = selectedEquipId === item.id;
                const inCart = cart.some((c) => c.equipmentId === item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedEquipId(item.id);
                      setError('');
                      if (quantity > item.quantity) setQuantity(item.quantity);
                    }}
                    className={`p-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/90 border-l-4 border-blue-800'
                        : inCart
                          ? 'bg-amber-50/60 border-l-4 border-amber-400'
                          : 'hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
                        <span className="font-bold text-blue-900 text-xs tracking-wide bg-blue-100/70 px-2 py-0.5 rounded shrink-0">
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
                        {inCart && (
                          <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 shrink-0">
                            В списке
                          </span>
                        )}
                      </div>
                      <span className="inline-block text-xs px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold rounded shrink-0">
                        Остаток: {item.quantity} {item.unit}
                      </span>
                    </div>

                    {(item.model || item.serialNumber) && (
                      <div className="text-xs text-slate-500 mt-1.5 break-words leading-relaxed">
                        {item.model && (
                          <span>
                            Модель:{' '}
                            <span className="text-slate-700">{item.model}</span>
                          </span>
                        )}
                        {item.model && item.serialNumber && (
                          <span className="text-slate-400"> • </span>
                        )}
                        {item.serialNumber && (
                          <span>
                            S/N:{' '}
                            <span className="font-mono text-slate-700">
                              {item.serialNumber}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {selectedEquip && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Параметры выдачи
            </div>

            <div className="bg-white p-3 rounded-lg border border-slate-200">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="font-bold text-blue-900 text-xs bg-blue-100/70 px-2 py-0.5 rounded">
                  {selectedEquip.inventoryNumber}
                </span>
                <span className="font-semibold text-slate-900 text-sm break-words">
                  {selectedEquip.name}
                </span>
              </div>
              {selectedEquip.model && (
                <div className="text-xs text-slate-500 break-words mt-1">
                  Модель:{' '}
                  <span className="text-slate-700">{selectedEquip.model}</span>
                </div>
              )}
              {selectedEquip.serialNumber && (
                <div className="text-xs text-slate-500 break-words">
                  S/N:{' '}
                  <span className="font-mono text-slate-700">
                    {selectedEquip.serialNumber}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <span className="block text-xs text-slate-500 mb-1">
                  Доступный остаток:
                </span>
                <div className="text-lg font-bold text-emerald-700">
                  {selectedEquip.quantity}{' '}
                  <span className="text-sm font-normal text-slate-600">
                    {selectedEquip.unit}
                  </span>
                </div>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <label
                  htmlFor="issue-quantity-input"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Количество к выдаче:
                </label>
                <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden w-full bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-2.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                    aria-label="Уменьшить"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    id="issue-quantity-input"
                    type="number"
                    min={1}
                    max={selectedEquip.quantity}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(
                        Math.max(
                          1,
                          Math.min(
                            selectedEquip.quantity,
                            Number(e.target.value) || 1
                          )
                        )
                      )
                    }
                    className="w-full text-center border-none focus:ring-0 text-base font-bold text-slate-900 py-1.5 outline-hidden"
                    required
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) =>
                        Math.min(selectedEquip.quantity, q + 1)
                      )
                    }
                    className="px-2.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                    aria-label="Увеличить"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Останется: {Math.max(0, selectedEquip.quantity - quantity)}{' '}
                  {selectedEquip.unit}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Добавить в список выдачи
            </button>

            <div>
              <label
                htmlFor="issue-note-input"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Примечание / Цель выдачи (необязательно):
              </label>
              <input
                id="issue-note-input"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Например: Полевые работы на объекте Южный"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Примечание применится ко всем позициям из списка.
              </p>
            </div>
          </div>
        )}

        {cart.length > 0 && (
          <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-blue-900 uppercase tracking-wider flex items-center gap-2">
                <Check className="w-4 h-4" />
                Список к выдаче ({cart.length})
              </h3>
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs text-red-600 hover:text-red-700 hover:underline cursor-pointer"
              >
                Очистить всё
              </button>
            </div>
            <div className="space-y-2">
              {cart.map((item, idx) => (
                <div
                  key={`${item.equipmentId}-${idx}`}
                  className="flex items-start justify-between gap-3 bg-white p-2.5 rounded-lg border border-blue-100 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-blue-900 text-xs bg-blue-100/70 px-1.5 py-0.5 rounded shrink-0">
                        {item.inventoryNumber}
                      </span>
                      <span className="text-slate-800 break-words">
                        {item.name}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-slate-900">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFromCart(idx)}
                      className="text-red-400 hover:text-red-600 transition-colors cursor-pointer"
                      aria-label="Удалить"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
