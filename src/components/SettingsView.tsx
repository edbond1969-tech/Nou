import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Building2,
  Check,
  CircleAlert,
  CloudUpload,
  Download,
  FileSpreadsheet,
  HardDriveDownload,
  HardDriveUpload,
  History,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  ActiveTab,
  BackupData,
  BitrixConfig,
  Employee,
  Equipment,
  ExportType,
  HistoryRecord,
} from '../types';
import { shareBackup } from '../utils/backup';
import { isBitrixConfigured } from '../utils/bitrix24';

interface SettingsViewProps {
  equipment: Equipment[];
  employees: Employee[];
  history: HistoryRecord[];
  bitrixConfig: BitrixConfig;
  isBitrixSyncing?: boolean;
  onOpenBitrixModal: () => void;
  onSyncBitrixEmployees: () => Promise<void>;
  onSyncBitrixWarehouse: () => Promise<void>;
  onNavigateToTab: (tab: ActiveTab) => void;
  onOpenImportModal: () => void;
  onOpenExportModal: (type: ExportType) => void;
  onOpenArchiveModal: () => void;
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
  isBitrixSyncing = false,
  onOpenBitrixModal,
  onSyncBitrixEmployees,
  onSyncBitrixWarehouse,
  onNavigateToTab,
  onOpenImportModal,
  onOpenExportModal,
  onOpenArchiveModal,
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
    <div className="max-w-3xl mx-auto space-y-6">
      {notice && (
        <div
          className={`p-4 border rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-sm ${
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

      {/* Блок Битрикс24 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Битрикс24 Профессионал
              </h2>
              <div className="text-xs text-slate-500 mt-0.5">
                {bitrixReady ? (
                  <>
                    <span className="font-semibold text-emerald-700">
                      Подключено
                    </span>
                    {bitrixConfig.portalDomain ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{bitrixConfig.portalDomain}</span>
                      </>
                    ) : null}
                    {bitrixConfig.listName ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>Список: {bitrixConfig.listName}</span>
                      </>
                    ) : null}
                  </>
                ) : (
                  'Сотрудники из Битрикс24, общий список склада и уведомления при выдаче'
                )}
              </div>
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

        {bitrixReady && (
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500 tabular-nums">
              {bitrixConfig.lastSyncAt
                ? `${bitrixConfig.lastSyncSummary || 'Синхронизация'} · ${bitrixConfig.lastSyncAt}`
                : 'Готово к синхронизации с порталом'}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onSyncBitrixEmployees}
                disabled={isBitrixSyncing}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {isBitrixSyncing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-blue-700" />
                )}
                Обновить сотрудников
              </button>
              <button
                type="button"
                onClick={onSyncBitrixWarehouse}
                disabled={isBitrixSyncing}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {isBitrixSyncing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                Выгрузить склад
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="text-center max-w-lg mx-auto mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            Настройки системы
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Управление данными, архивацией, импортом и экспортом оборудования
          </p>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              id="btn-settings-history"
              type="button"
              onClick={() => onNavigateToTab('history')}
              className="flex items-center justify-center gap-2.5 p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-slate-900 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            >
              <History className="w-4 h-4 text-blue-700" />
              История
            </button>
            <button
              id="btn-settings-archive-period"
              type="button"
              onClick={() => onOpenExportModal('history_period')}
              className="flex items-center justify-center gap-2.5 p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-slate-900 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-700" />
              Экспорт истории за период
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              id="btn-settings-export"
              type="button"
              onClick={() => onOpenExportModal('equipment')}
              className="flex items-center justify-center gap-2.5 p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-slate-900 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            >
              <Download className="w-4 h-4 text-blue-700" />
              Экспорт
            </button>
            <button
              id="btn-settings-import"
              type="button"
              onClick={onOpenImportModal}
              className="flex items-center justify-center gap-2.5 p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-slate-900 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            >
              <Upload className="w-4 h-4 text-blue-700" />
              Импорт
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              id="btn-settings-backup"
              type="button"
              onClick={handleBackup}
              disabled={isBackingUp}
              className="flex items-center justify-center gap-2.5 p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            >
              <HardDriveDownload className="w-4 h-4 text-slate-600" />
              {isBackingUp ? 'Подготовка...' : 'Резервная копия'}
            </button>
            <button
              id="btn-settings-restore"
              type="button"
              onClick={() => restoreInputRef.current?.click()}
              className="flex items-center justify-center gap-2.5 p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            >
              <HardDriveUpload className="w-4 h-4 text-slate-600" />
              Восстановить БД
            </button>
          </div>

          <button
            id="btn-settings-cleanup-history"
            type="button"
            onClick={onOpenArchiveModal}
            className="w-full flex items-center justify-center gap-2.5 p-4 rounded-xl border border-amber-300 bg-amber-50/70 hover:bg-amber-100 text-amber-900 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
          >
            <Archive className="w-4 h-4 text-amber-700" />
            Архивировать и очистить историю
          </button>

          <div className="pt-2">
            <button
              id="btn-settings-delete-all-equipment"
              type="button"
              onClick={() => setShowClearConfirm(true)}
              className="w-full flex items-center justify-center gap-2 p-3 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Очистить оборудование (удалить всё из каталога)
            </button>
          </div>
        </div>

        {onOpenExitModal && (
          <div className="mt-6 pt-6 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-red-50/60 border border-red-200/80 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <LogOut className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Выход из приложения
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Отдельная кнопка закрытия программы.
                  </div>
                </div>
              </div>
              <button
                id="btn-settings-exit-app"
                type="button"
                onClick={onOpenExitModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
                Закрыть приложение
              </button>
            </div>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            База данных: <strong>Локальная</strong>
            <div className="text-[11px] text-slate-400">
              {equipment.length} поз. • {employees.length} сотр. •{' '}
              {history.length} записей
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Сброс к исходным демо-данным
          </button>
        </div>
      </div>

      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl border border-red-200">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">
                Очистить всё оборудование?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Все позиции будут удалены из базы.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAllEquipment();
                  setShowClearConfirm(false);
                  showNotice('Все позиции оборудования успешно удалены');
                }}
                className="px-4 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg cursor-pointer"
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl border border-slate-200">
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">
                Сбросить базу?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Будут восстановлены демонстрационные записи.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetToDefaults();
                  setShowResetConfirm(false);
                  showNotice('Данные сброшены к демонстрационным');
                }}
                className="px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg cursor-pointer"
              >
                Сбросить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}