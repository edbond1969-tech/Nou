import React, { useEffect, useState } from 'react';
import { Check, PackagePlus, Pen } from 'lucide-react';
import { Equipment, EquipmentStatus } from '../types';
import { Modal } from './ui/Modal';
import { ControlledInput } from './ui/ControlledInput';

interface AddEditEquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Omit<Equipment, 'id'>, editId?: number) => void;
  editingItem: Equipment | null;
}

export function AddEditEquipmentModal({
  isOpen,
  onClose,
  onSave,
  editingItem,
}: AddEditEquipmentModalProps) {
  const [inventoryNumber, setInventoryNumber] = useState('');
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('шт');
  const [status, setStatus] = useState<EquipmentStatus>('available');
  const [isConsumable, setIsConsumable] = useState(false);

  useEffect(() => {
    if (editingItem) {
      setInventoryNumber(editingItem.inventoryNumber);
      setName(editingItem.name);
      setModel(editingItem.model || '');
      setSerialNumber(editingItem.serialNumber || '');
      setQuantity(editingItem.quantity);
      setUnit(editingItem.unit || 'шт');
      setStatus(editingItem.status);
      setIsConsumable(editingItem.isConsumable);
    } else {
      setInventoryNumber(
        `БП-${String(Math.floor(1000 + Math.random() * 90000)).padStart(6, '0')}`
      );
      setName('');
      setModel('');
      setSerialNumber('');
      setQuantity(1);
      setUnit('шт');
      setStatus('available');
      setIsConsumable(false);
    }
  }, [editingItem, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inventoryNumber.trim() || !name.trim()) return;
    const qty = Number(quantity) || 0;
    onSave(
      {
        inventoryNumber: inventoryNumber.trim(),
        name: name.trim(),
        model: model.trim(),
        serialNumber: serialNumber.trim(),
        quantity: qty,
        unit: unit.trim() || 'шт',
        status: qty === 0 ? 'issued' : status,
        isConsumable,
      },
      editingItem ? editingItem.id : undefined
    );
    onClose();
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
        id="btn-save-equipment"
        type="submit"
        form="equipment-form"
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Check className="w-4 h-4" />
        {editingItem ? 'Сохранить изменения' : 'Добавить оборудование'}
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingItem ? 'Редактирование карточки' : 'Новое оборудование'}
      subtitle={
        editingItem
          ? `Редактирование реквизитов позиции «${editingItem.name}»`
          : 'Заполните параметры единицы учёта для добавления в каталог'
      }
      icon={
        editingItem ? (
          <Pen className="w-5 h-5" />
        ) : (
          <PackagePlus className="w-5 h-5" />
        )
      }
      size="md"
      footer={footer}
    >
      <form id="equipment-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Инв. номер <span className="text-red-500">*</span>
            </label>
            <ControlledInput
              value={inventoryNumber}
              onChange={setInventoryNumber}
              placeholder="БП-000091"
              required
              autoCapitalize="characters"
              inputClassName="font-bold text-blue-900 bg-blue-50/50"
            />
            <span className="text-[11px] text-slate-400">
              Цвет по ТЗ: тёмно-синий
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Наименование <span className="text-red-500">*</span>
            </label>
            <ControlledInput
              value={name}
              onChange={setName}
              placeholder="Сканер, Тахеометр, Ноутбук..."
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Модель и характеристики
          </label>
          <ControlledInput
            value={model}
            onChange={setModel}
            placeholder="Сканер лазерный Faro Focus Premium (70), XPS 15..."
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Серийный номер (S/N)
          </label>
          <ControlledInput
            value={serialNumber}
            onChange={setSerialNumber}
            placeholder="LLS 092230262, б/н..."
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Количество <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min={0}
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.max(0, parseInt(e.target.value, 10) || 0))
              }
              required
              className="w-full px-3 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Ед. изм.
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 outline-hidden"
            >
              <option value="шт">шт</option>
              <option value="компл">компл</option>
              <option value="м">м</option>
              <option value="упак">упак</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Статус
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 outline-hidden"
            >
              <option value="available">В наличии</option>
              <option value="issued">Выдано</option>
              <option value="maintenance">В ремонте</option>
              <option value="written_off">Списано</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isConsumable}
              onChange={(e) => setIsConsumable(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-slate-800">
              Расходный материал (рулетки, маркеры, канцелярия)
            </span>
          </label>
        </div>
      </form>
    </Modal>
  );
}
