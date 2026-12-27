import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronRight,
  CircleAlert,
  HardDriveDownload,
  HardDriveUpload,
  History,
  LogOut,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  ActiveTab,
  BackupData,
  BitrixConfig,
  Employee,
  Equipment,
  HistoryRecord,
} from '../types';
import { shareBackup } from '../utils/backup';
import { isBitrixConfigured } from '../utils/bitrix24';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface SettingsViewProps {
  equipment: Equipment[];
  employees: Employee[];
  history: HistoryRecord[];
  bitrixConfig: BitrixConfig;
  onOpenBitrixModal: () => void;
  onNavigateToTab: (tab: ActiveTab) => void;
  onDeleteAllEquipment: () => void;
  onRestoreBackup: (data: BackupData) => void;
  onResetToDefaults: () => void;
  onOpenExitModal?: () => void;
}

export function SettingsView({
  equipment,
  employees,
  history,
  bitrixConfig,
  onOpenBitrixModal,
  onNavigateToTab,
  onDeleteAllEquipment,
  onRestoreBackup,
  onResetToDefaults,
  onOpenExitModal,
}: SettingsViewProps) {
  const [notice, setNotice] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 4000);
  };

  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      const res = await shareBackup({ equipment, employees, history });
      if (res.success || res.message !== 'Отправка отменена') {
        showNotice(res.message, res.success ? 'success' : 'error');
      }
    } catch (err: unknown) {
      console.error(err);
      const msg =
        err instanceof Error ? err.message : 'Ошибка сохранения резервной копии';
      showNotice(msg, 'error');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestoreChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        if (
          parsed &&
          Array.isArray(parsed.equipment) &&
          Array.isArray(parsed.employees)
        ) {
          onRestoreBackup({
            equipment: parsed.equipment,
            employees: parsed.employees,
            history: parsed.history || [],
          });
          showNotice('База данных успешно восстановлена из резервной копии');
        } else {
          showNotice('Файл резервной копии имеет неверный формат', 'error');
        }
      } catch {
        showNotice('Ошибка при чтении файла резервной копии', 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const bitrixReady = isBitrixConfigured(bitrixConfig);

  return (
    <div className="max-w-2xl mx-auto space-y-4 sm:space-y-5">
      {notice && (
        <div
          className={`p-3.5 border rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-xs ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.type === 'error' ? (
            <CircleAlert className="w-4 h-4 text-red-600 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <input
        type="file"
        ref={restoreInputRef}
        onChange={handleRestoreChange}
        accept=".json"
        className="hidden"
      />

      {/* Интеграция с Битрикс24 */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">
                Битрикс24 Профессионал
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {bitrixReady ? (
                  <>
                    <span className="font-semibold text-emerald-700">
                      Подключено
                    </span>
                    {bitrixConfig.portalDomain ? (
                      <span> · {bitrixConfig.portalDomain}</span>
                    ) : null}
                    {bitrixConfig.listName ? (
                      <span> · Список: {bitrixConfig.listName}</span>
                    ) : null}
                  </>
                ) : (
                  'Подключите портал для синхронизации сотрудников, склада и уведомлений'
                )}
              </p>
              {bitrixReady && bitrixConfig.lastSyncAt && (
                <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                  {bitrixConfig.lastSyncSummary || 'Синхронизация'} ·{' '}
                  {bitrixConfig.lastSyncAt}
                </p>
              )}
            </div>
          </div>

          <button
            id="btn-settings-bitrix24"
            type="button"
            onClick={onOpenBitrixModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {bitrixReady ? 'Настройки Битрикс24' : 'Подключить Битрикс24'}
          </button>
        </div>
      </section>

      {/* Ссылка на историю только для мобильных (на десктопе есть отдельная вкладка) */}
      <button
        id="btn-settings-history"
        type="button"
        onClick={() => onNavigateToTab('history')}
        className="md:hidden w-full bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 shadow-xs flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-blue-700 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900">
              История операций
            </div>
            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {history.length} записей · экспорт и архив внутри
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {/* Резервная копия базы */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Резервная копия данных
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Локальная база: {equipment.length} поз. · {employees.length} сотр. ·{' '}
            {history.length} записей
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            id="btn-settings-backup"
            type="button"
            onClick={handleBackup}
            disabled={isBackingUp}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-semibold text-sm transition-colors cursor-pointer"
          >
            <HardDriveDownload className="w-4 h-4 text-blue-700" />
            {isBackingUp ? 'Подготовка...' : 'Сохранить копию'}
          </button>
          <button
            id="btn-settings-restore"
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors cursor-pointer"
          >
            <HardDriveUpload className="w-4 h-4 text-slate-600" />
            Восстановить из файла
          </button>
        </div>
      </section>

      {/* Обслуживание и выход */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            id="btn-settings-delete-all-equipment"
            type="button"
            onClick={() => setShowClearConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Очистить каталог
          </button>
          <button
            id="btn-settings-reset-defaults"
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Сбросить к демо-данным
          </button>
        </div>

        {onOpenExitModal && (
          <button
            id="btn-settings-exit-app"
            type="button"
            onClick={onOpenExitModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-slate-700 hover:text-red-700 hover:bg-red-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Закрыть приложение
          </button>
        )}
      </section>

      <ConfirmDialog
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={() => {
          onDeleteAllEquipment();
          setShowClearConfirm(false);
          showNotice('Все позиции оборудования успешно удалены');
        }}
        title="Очистить каталог оборудования?"
        description="Все позиции будут удалены из локальной базы данных."
        icon={<AlertTriangle className="w-6 h-6" />}
        confirmText="Удалить всё"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={() => {
          onResetToDefaults();
          setShowResetConfirm(false);
          showNotice('Данные сброшены к демонстрационным');
        }}
        title="Сбросить к демо-данным?"
        description="Текущие записи будут заменены демонстрационными примерами."
        icon={<RefreshCw className="w-6 h-6" />}
        confirmText="Сбросить"
        variant="primary"
      />
    </div>
  );
}