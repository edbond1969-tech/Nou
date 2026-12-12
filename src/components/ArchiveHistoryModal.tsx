import React, { useState } from 'react';
import { AlertTriangle, Archive, Check, CircleAlert } from 'lucide-react';
import { HistoryRecord } from '../types';
import { downloadOrShareCsv, exportHistoryToCsv } from '../utils/csvUtils';
import { Modal } from './ui/Modal';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface ArchiveHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryRecord[];
  onArchiveConfirm: (archivedIds: number[]) => void;
}

export function ArchiveHistoryModal({
  isOpen,
  onClose,
  history,
  onArchiveConfirm,
}: ArchiveHistoryModalProps) {
  const [cutoffDate, setCutoffDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 2);
    return d.toISOString().split('T')[0];
  });
  const [isDone, setIsDone] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recordsToArchive = history.filter(
    (h) => h.date.split(' ')[0] < cutoffDate
  );

  const handleConfirm = async () => {
    if (recordsToArchive.length === 0) return;
    setError(null);
    try {
      const csv = exportHistoryToCsv(recordsToArchive);
      await downloadOrShareCsv(csv, `архив_истории_до_${cutoffDate}.csv`);
      const ids = recordsToArchive.map((h) => h.id);
      onArchiveConfirm(ids);
      setShowConfirm(false);
      setIsDone(true);
      setTimeout(() => {
        setIsDone(false);
        onClose();
      }, 1500);
    } catch (err: unknown) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : 'Не удалось сохранить CSV-архив'
      );
      setShowConfirm(false);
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
        id="btn-confirm-archive"
        type="button"
        disabled={recordsToArchive.length === 0 || isDone}
        onClick={() => setShowConfirm(true)}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Archive className="w-4 h-4" />
        Архивировать и очистить ({recordsToArchive.length})
      </button>
    </>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Архивация и очистка истории"
        subtitle="Выгрузка старых записей в архивный CSV и удаление из БД"
        icon={<Archive className="w-5 h-5" />}
        size="sm"
        footer={footer}
      >
        <div className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
              <CircleAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Архивировать записи старше даты:
            </label>
            <input
              type="date"
              value={cutoffDate}
              onChange={(e) => setCutoffDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 outline-hidden"
            />
          </div>

          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Внимание:
            </div>
            <p>
              Будет выгружено в файл и удалено из основной базы{' '}
              <strong>{recordsToArchive.length}</strong> записей, созданных
              ранее чем <strong>{cutoffDate}</strong>.
            </p>
            <p className="text-slate-500 text-[11px]">
              Архивный CSV-файл откроется в системном меню «Поделиться» — вы
              сможете сохранить его в файловый менеджер, отправить в Telegram
              или почту.
            </p>
          </div>

          {isDone && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              Успешно архивировано и удалено!
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleConfirm}
        title="Архивировать и удалить записи?"
        description={
          <>
            Будет выгружено <strong>{recordsToArchive.length}</strong> записей в
            CSV-файл и безвозвратно удалено из базы.
          </>
        }
        icon={<Archive className="w-6 h-6" />}
        confirmText="Архивировать"
        cancelText="Отмена"
        variant="danger"
      />
    </>
  );
}
