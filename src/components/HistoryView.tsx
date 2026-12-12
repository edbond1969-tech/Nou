import React, { useState } from 'react';
import { Archive, Download, Search } from 'lucide-react';
import { HistoryRecord } from '../types';
import { SearchInput } from './ui/SearchInput';

interface HistoryViewProps {
  history: HistoryRecord[];
  onOpenExportModal: () => void;
  onOpenArchiveModal: () => void;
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

export function HistoryView({
  history,
  onOpenExportModal,
  onOpenArchiveModal,
}: HistoryViewProps) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const q = normalize(search);

  const filtered = history
    .filter((rec) => {
      if (actionFilter !== 'all' && rec.action !== actionFilter) return false;
      const datePart = rec.date.split(' ')[0];
      if ((dateFrom && datePart < dateFrom) || (dateTo && datePart > dateTo)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        rec.inventoryNumber,
        rec.equipmentName,
        rec.employeeName,
        rec.note,
      ]
        .map(normalize)
        .join(' ');
      return haystack.includes(q);
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              История операций и движения оборудования
            </h2>
            <p className="text-xs text-slate-500">
              Полный аудит выдачи, приёмки, списания и поступления мат.
              ценностей
            </p>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <button
              id="btn-export-history-csv"
              type="button"
              onClick={onOpenExportModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Экспорт истории в CSV
            </button>
            <button
              id="btn-archive-history"
              type="button"
              onClick={onOpenArchiveModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs sm:text-sm font-medium rounded-xl transition-colors cursor-pointer"
            >
              <Archive className="w-4 h-4" />
              Архивировать и очистить
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Поиск по инв. №, ФИО, прибору..."
            icon={Search}
          />
          <div>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden"
            >
              <option value="all">Все действия</option>
              <option value="Выдача">Только Выдача</option>
              <option value="Возврат">Только Возврат</option>
              <option value="Поступление">Только Поступление</option>
              <option value="Списание">Только Списание</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 shrink-0">C:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-hidden"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 shrink-0">По:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white outline-hidden"
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <p className="text-sm font-semibold text-slate-800">
              Записи не найдены
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Нет записей, соответствующих выбранным критериям фильтрации
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Дата и время</th>
                  <th className="py-3 px-4">Действие</th>
                  <th className="py-3 px-4">Инв. номер</th>
                  <th className="py-3 px-4">Оборудование</th>
                  <th className="py-3 px-4">Сотрудник</th>
                  <th className="py-3 px-4">Кол-во</th>
                  <th className="py-3 px-4">Примечание</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filtered.map((rec) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                      {rec.date}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                          rec.action === 'Выдача'
                            ? 'bg-blue-100 text-blue-900'
                            : rec.action === 'Возврат'
                              ? 'bg-emerald-100 text-emerald-900'
                              : rec.action === 'Поступление'
                                ? 'bg-purple-100 text-purple-900'
                                : 'bg-red-100 text-red-900'
                        }`}
                      >
                        {rec.action}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-blue-900 tracking-wide text-xs bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                        {rec.inventoryNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 text-xs">
                        {rec.equipmentName}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">
                        {rec.employeeName}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {rec.quantity} шт.
                    </td>
                    <td
                      className="py-3 px-4 text-slate-500 max-w-xs truncate"
                      title={rec.note}
                    >
                      {rec.note || (
                        <span className="text-slate-300 italic">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
