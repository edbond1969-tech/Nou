import React from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface ExitConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmExit: () => void;
}

export function ExitConfirmModal({
  isOpen,
  onClose,
  onConfirmExit,
}: ExitConfirmModalProps) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirmExit}
      title="Закрыть приложение?"
      description={
        <div className="space-y-3 text-left">
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-emerald-800 leading-relaxed">
              <p className="font-semibold">Все данные сохранены</p>
              <p className="mt-0.5 text-emerald-700">
                Журнал операций, карточки оборудования и список сотрудников
                сохранены в памяти устройства.
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-600 text-center">
            Вы действительно хотите завершить работу и закрыть приложение?
          </p>
        </div>
      }
      icon={<LogOut className="w-6 h-6" />}
      confirmText="Закрыть приложение"
      cancelText="Отмена"
      variant="danger"
    />
  );
}
