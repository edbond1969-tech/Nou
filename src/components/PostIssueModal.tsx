import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileDown,
  Loader2,
  Printer,
} from 'lucide-react';
import {
  BatchIssuePayloadItem,
  Employee,
  Equipment,
  IssuedItemTracking,
} from '../types';
import {
  exportEmployeeEquipmentPdf,
  exportIssueReceiptPdf,
} from '../utils/pdfExport';
import { Modal } from './ui/Modal';

export interface PostIssueSummary {
  employee: Employee;
  items: BatchIssuePayloadItem[];
  bitrixStatus: 'off' | 'pending' | 'done' | 'error';
  bitrixText: string;
}

interface PostIssueModalProps {
  summary: PostIssueSummary | null;
  equipment: Equipment[];
  issuedItems: IssuedItemTracking[];
  onClose: () => void;
}

export function PostIssueModal({
  summary,
  equipment,
  issuedItems,
  onClose,
}: PostIssueModalProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  if (!summary) return null;

  const totalUnits = summary.items.reduce((s, it) => s + it.quantity, 0);

  const handlePrintBatch = async () => {
    setIsExporting(true);
    setPdfError(null);
    try {
      await exportIssueReceiptPdf(
        summary.employee,
        summary.items.map((it) => ({
          equipmentId: it.equipmentId,
          quantity: it.quantity,
        })),
        equipment
      );
    } catch (err: unknown) {
      setPdfError(
        err instanceof Error ? err.message : 'Не удалось сформировать PDF'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintAllForEmployee = async () => {
    setIsExporting(true);
    setPdfError(null);
    try {
      await exportEmployeeEquipmentPdf(
        summary.employee,
        issuedItems,
        equipment
      );
    } catch (err: unknown) {
      setPdfError(
        err instanceof Error ? err.message : 'Не удалось сформировать PDF'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal
      isOpen={!!summary}
      onClose={onClose}
      title="Выдача оформлена"
      subtitle={`${summary.employee.name} · ${totalUnits} шт.`}
      icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
      size="md"
      footer={
        <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrintAllForEmployee}
            disabled={isExporting}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            Весь список сотрудника (PDF)
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintBatch}
              disabled={isExporting}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Printer className="w-4 h-4" />
              )}
              Распечатать / PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              Готово
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50/60">
          {summary.items.map((item, idx) => {
            const eq = equipment.find((e) => e.id === item.equipmentId);
            return (
              <div
                key={`${item.equipmentId}-${idx}`}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">
                    {eq?.inventoryNumber ? (
                      <span className="text-blue-800 mr-1.5 tabular-nums">
                        {eq.inventoryNumber}
                      </span>
                    ) : null}
                    {eq?.name || 'Оборудование'}
                  </div>
                  {eq?.model ? (
                    <div className="text-xs text-slate-500 truncate">
                      {eq.model}
                    </div>
                  ) : null}
                </div>
                <span className="font-bold text-slate-900 tabular-nums shrink-0">
                  {item.quantity} {eq?.unit || 'шт'}
                </span>
              </div>
            );
          })}
        </div>

        {summary.bitrixStatus !== 'off' && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
              summary.bitrixStatus === 'error'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-blue-50/70 border-blue-200 text-blue-900'
            }`}
          >
            {summary.bitrixStatus === 'pending' ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0 text-blue-700" />
            ) : (
              <Building2 className="w-4 h-4 shrink-0" />
            )}
            <span>{summary.bitrixText}</span>
          </div>
        )}

        {pdfError && (
          <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-red-700">
            {pdfError}
          </div>
        )}
      </div>
    </Modal>
  );
}