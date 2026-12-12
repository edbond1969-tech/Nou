import React from 'react';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  icon: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary' | 'success';
  hideCancel?: boolean;
}

const VARIANT_STYLES: Record<
  'danger' | 'primary' | 'success',
  { iconBg: string; btn: string }
> = {
  danger: {
    iconBg: 'bg-red-100 text-red-600',
    btn: 'bg-red-600 hover:bg-red-700',
  },
  primary: {
    iconBg: 'bg-blue-100 text-blue-700',
    btn: 'bg-blue-700 hover:bg-blue-800',
  },
  success: {
    iconBg: 'bg-emerald-100 text-emerald-700',
    btn: 'bg-emerald-600 hover:bg-emerald-700',
  },
};

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  icon,
  confirmText = 'Подтвердить',
  cancelText = 'Отмена',
  variant = 'primary',
  hideCancel = false,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const styles = VARIANT_STYLES[variant];

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-200">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${styles.iconBg}`}
        >
          {icon}
        </div>
        <div className="text-center">
          <h4 className="text-sm font-bold text-slate-900">{title}</h4>
          <div className="text-xs text-slate-500 mt-1">{description}</div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          {!hideCancel && (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`px-3.5 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer ${styles.btn}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
