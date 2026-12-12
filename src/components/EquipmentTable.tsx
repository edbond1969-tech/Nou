import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Download,
  Pen,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Equipment } from '../types';
import { SearchInput } from './ui/SearchInput';

interface EquipmentTableProps {
  equipment: Equipment[];
  onOpenAddModal: () => void;
  onEditEquipment: (item: Equipment) => void;
  onDeleteEquipment: (id: number) => void;
  onOpenImportModal: () => void;
  onOpenExportModal: () => void;
  onQuickIssue: (item: Equipment) => void;
  onUpdateQuantity: (id: number, delta: number) => void;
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

function getStatusBadge(item: Equipment) {
  if (item.status === 'maintenance') {
    return {
      label: 'В ремонте',
      classes: 'bg-orange-100 text-orange-800',
      canIssue: false,
    };
  }
  if (item.status === 'written_off') {
    return {
      label: 'Списано',
      classes: 'bg-red-100 text-red-800',
      canIssue: false,
    };
  }
  if (item.quantity > 0) {
    return {
      label: 'В наличии',
      classes: 'bg-emerald-100 text-emerald-800',
      canIssue: true,
    };
  }
  return {
    label: 'Выдано',
    classes: 'bg-amber-100 text-amber-800',
    canIssue: false,
  };
}

export function EquipmentTable({
  equipment,
  onOpenAddModal,
  onEditEquipment,
  onDeleteEquipment,
  onOpenImportModal,
  onOpenExportModal,
  onQuickIssue,
  onUpdateQuantity,
}: EquipmentTableProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<
    'all' | 'available' | 'issued' | 'consumable' | 'maintenance'
  >('all');

  const q = normalize(search);

  const filtered = equipment.filter((item) => {
    if (
      filter === 'available' &&
      (item.quantity <= 0 ||
        item.status === 'maintenance' ||
        item.status === 'written_off')
    )
      return false;
    if (filter === 'issued' && item.quantity > 0) return false;
    if (filter === 'consumable' && !item.isConsumable) return false;
    if (filter === 'maintenance' && item.status !== 'maintenance') return false;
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

  const availableCount = equipment.filter(
    (e) =>
      e.quantity > 0 && e.status !== 'maintenance' && e.status !== 'written_off'
  ).length;
  const issuedCount = equipment.filter((e) => e.quantity === 0).length;
  const consumableCount = equipment.filter((e) => e.isConsumable).length;
  const maintenanceCount = equipment.filter(
    (e) => e.status === 'maintenance'
  ).length;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Каталог оборудования и материалов
            </h2>
            <p className="text-xs text-slate-500">
              Полный перечень материальных ценностей, приборов, инструментов и
              расходников
            </p>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <button
              id="btn-add-equipment-catalog"
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Добавить
            </button>
            <button
              id="btn-import-equipment-catalog"
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-medium rounded-xl transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Импорт CSV
            </button>
            <button
              id="btn-export-equipment-catalog"
              type="button"
              onClick={onOpenExportModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-medium rounded-xl transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Экспорт CSV
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex-1 max-w-md">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Поиск по инв. номеру, названию, модели или S/N..."
              icon={Search}
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Все ({equipment.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('available')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === 'available'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              В наличии ({availableCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('issued')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === 'issued'
                  ? 'bg-amber-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Выдано ({issuedCount})
            </button>
            {maintenanceCount > 0 && (
              <button
                type="button"
                onClick={() => setFilter('maintenance')}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filter === 'maintenance'
                    ? 'bg-orange-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                В ремонте ({maintenanceCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setFilter('consumable')}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === 'consumable'
                  ? 'bg-purple-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Расходники ({consumableCount})
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <p className="text-sm font-semibold text-slate-800">
              Оборудование не найдено
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Попробуйте изменить поисковый запрос или фильтры
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((item) => {
                const badge = getStatusBadge(item);
                return (
                  <div
                    key={item.id}
                    className="p-4 space-y-3 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onEditEquipment(item)}
                        className="text-left font-bold text-blue-900 tracking-wide text-xs bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                        title="Нажмите для редактирования"
                      >
                        {item.inventoryNumber}
                      </button>
                      <div className="flex items-center gap-1.5">
                        {item.isConsumable && (
                          <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded">
                            Расходник
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>

                    <div
                      onClick={() => onEditEquipment(item)}
                      className="cursor-pointer group"
                      title="Нажмите для редактирования карточки"
                    >
                      <h3 className="font-semibold text-slate-900 text-sm group-hover:text-blue-700 transition-colors flex items-center justify-between">
                        <span>{item.name}</span>
                        <Pen className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </h3>
                      <div className="text-xs text-slate-500 mt-0.5 space-y-0.5">
                        {item.model && (
                          <div>
                            Модель:{' '}
                            <span className="text-slate-700">{item.model}</span>
                          </div>
                        )}
                        {item.serialNumber && (
                          <div>
                            S/N:{' '}
                            <span className="font-mono text-slate-700">
                              {item.serialNumber}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 gap-2">
                      <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
                        <span className="text-xs text-slate-500">Остаток:</span>
                        <span
                          className={`font-bold text-xs ${
                            item.quantity > 0
                              ? 'text-emerald-700'
                              : 'text-slate-400'
                          }`}
                        >
                          {item.quantity} {item.unit}
                        </span>
                        <div className="flex items-center ml-1 border-l border-slate-200 pl-1">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, -1)}
                            disabled={item.quantity <= 0}
                            className="px-1 text-xs text-slate-600 hover:bg-slate-200 rounded disabled:opacity-30 cursor-pointer"
                          >
                            -
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, 1)}
                            className="px-1 text-xs text-slate-600 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {badge.canIssue && (
                          <button
                            type="button"
                            onClick={() => onQuickIssue(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                            title="Выдать сотруднику"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            Выдать
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteEquipment(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Удалить"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
                    <th className="py-3 px-4">Наименование</th>
                    <th className="py-3 px-4">Модель</th>
                    <th className="py-3 px-4">Серийный номер</th>
                    <th className="py-3 px-4">Остаток</th>
                    <th className="py-3 px-4">Статус</th>
                    <th className="py-3 px-4 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((item) => {
                    const badge = getStatusBadge(item);
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onEditEquipment(item)}
                            className="font-bold text-blue-900 tracking-wide text-xs bg-blue-50/80 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded transition-colors cursor-pointer text-left"
                            title="Нажмите для редактирования"
                          >
                            {item.inventoryNumber}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <div
                            onClick={() => onEditEquipment(item)}
                            className="font-semibold text-slate-900 text-sm hover:text-blue-700 cursor-pointer transition-colors"
                            title="Нажмите для редактирования карточки"
                          >
                            {item.name}
                          </div>
                          {item.isConsumable && (
                            <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded">
                              Расходный материал
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div
                            className="text-xs text-slate-700 truncate"
                            title={item.model}
                          >
                            {item.model || (
                              <span className="text-slate-300 italic">
                                не указана
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-slate-600 text-xs">
                            {item.serialNumber || (
                              <span className="text-slate-300 italic">б/н</span>
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-bold text-sm ${
                                item.quantity > 0
                                  ? 'text-emerald-700'
                                  : 'text-slate-400'
                              }`}
                            >
                              {item.quantity}
                            </span>
                            <span className="text-slate-500 text-xs">
                              {item.unit}
                            </span>
                            <div className="flex items-center ml-2 border border-slate-200 rounded">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.id, -1)}
                                disabled={item.quantity <= 0}
                                className="px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                title="Уменьшить остаток на 1"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(item.id, 1)}
                                className="px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                                title="Увеличить остаток на 1"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {badge.canIssue && (
                              <button
                                type="button"
                                onClick={() => onQuickIssue(item)}
                                className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="Выдать сотруднику"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onEditEquipment(item)}
                              className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="Редактировать"
                            >
                              <Pen className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEquipment(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Удалить"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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