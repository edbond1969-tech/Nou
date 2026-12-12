import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CircleAlert,
  Download,
  History,
  Package,
  Users,
} from 'lucide-react';
import { Employee, Equipment, ExportType, HistoryRecord } from '../types';
import {
  downloadOrShareCsv,
  exportEmployeesToCsv,
  exportEquipmentToCsv,
  exportHistoryToCsv,
} from '../utils/csvUtils';
import { Modal } from './ui/Modal';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  equipment: Equipment[];
  employees: Employee[];
  history: HistoryRecord[];
  initialType?: ExportType;
}

export function ExportModal({
  isOpen,
  onClose,
  equipment,
  employees,
  history,
  initialType = 'equipment',
}: ExportModalProps) {
  const [selectedType, setSelectedType] = useState<
    'equipment' | 'employees' | 'history'
  >(initialType === 'history_period' ? 'history' : initialType);
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedType(
        initialType === 'history_period' ? 'history' : initialType
      );
      setError(null);
    }
  }, [isOpen, initialType]);

  const filteredHistoryCount = history.filter((h) => {
    const datePart = h.date.split(' ')[0];
    return !((dateFrom && datePart < dateFrom) || (dateTo && datePart > dateTo));
  }).length;

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setError(null);
    try {
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      if (selectedType === 'equipment') {
        const csv = exportEquipmentToCsv(equipment);
        await downloadOrShareCsv(csv, `оборудование_${ts}.csv`);
      } else if (selectedType === 'employees') {
        const csv = exportEmployeesToCsv(employees);
        await downloadOrShareCsv(csv, `сотрудники_${ts}.csv`);
      } else if (selectedType === 'history') {
        const subset = history.filter((h) => {
          const datePart = h.date.split(' ')[0];
          return !(
            (dateFrom && datePart < dateFrom) ||
            (dateTo && datePart > dateTo)
          );
        });
        const csv = exportHistoryToCsv(subset);
        await downloadOrShareCsv(
          csv,
          `история_${dateFrom || 'все'}_по_${dateTo || 'все'}_${ts}.csv`
        );
      }
      onClose();
    } catch (err: unknown) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : 'Не удалось выгрузить CSV-файл'
      );
    } finally {
      setIsExporting(false);
    }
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
        id="btn-download-csv"
        type="button"
        onClick={handleExport}
        disabled={isExporting}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4" />
        {isExporting ? 'Подготовка...' : 'Скачать CSV файл'}
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Экспорт данных в CSV / Excel"
      subtitle="Выгрузка с поддержкой UTF-8 BOM для корректного открытия в Excel"
      icon={<Download className="w-5 h-5" />}
      size="sm"
      footer={footer}
    >
      <div className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl">
            <CircleAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Что выгружать:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSelectedType('equipment')}
              className={`p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-colors cursor-pointer ${
                selectedType === 'equipment'
                  ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Package className="w-5 h-5 text-blue-700" />
              <span className="text-xs font-bold text-slate-900">
                Оборудование
              </span>
              <span className="text-[11px] text-slate-500">
                {equipment.length} записей
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedType('employees')}
              className={`p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-colors cursor-pointer ${
                selectedType === 'employees'
                  ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Users className="w-5 h-5 text-blue-700" />
              <span className="text-xs font-bold text-slate-900">
                Сотрудники
              </span>
              <span className="text-[11px] text-slate-500">
                {employees.length} записей
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedType('history')}
              className={`p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-colors cursor-pointer ${
                selectedType === 'history'
                  ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <History className="w-5 h-5 text-blue-700" />
              <span className="text-xs font-bold text-slate-900">История</span>
              <span className="text-[11px] text-slate-500">
                {history.length} записей
              </span>
            </button>
          </div>
        </div>

        {selectedType === 'history' && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Calendar className="w-4 h-4 text-blue-700" />
              Выбор периода истории операций
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  С даты:
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-hidden"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  По дату:
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-hidden"
                />
              </div>
            </div>
            <div className="text-xs text-slate-600 flex items-center justify-between pt-1">
              <span>Будет выгружено записей:</span>
              <span className="font-bold text-blue-800">
                {filteredHistoryCount}
              </span>
            </div>
          </div>
        )}

        <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-blue-900">Формат файла:</div>
          <div>• Разделитель: точка с запятой «;»</div>
          <div>• Кодировка: UTF-8 с BOM (без кракозябр в Excel)</div>
        </div>
      </div>
    </Modal>
  );
}
