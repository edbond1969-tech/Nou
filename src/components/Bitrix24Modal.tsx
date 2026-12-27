import React, { useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CloudUpload,
  Download,
  FolderPlus,
  Link2,
  ListChecks,
  Loader2,
  RefreshCw,
  Unlink,
  Users,
} from 'lucide-react';
import {
  BitrixConfig,
  BitrixListSummary,
  Employee,
  Equipment,
  IssuedItemTracking,
} from '../types';
import {
  clearBitrixConfig,
  ensureBitrixWarehouseList,
  extractDomainFromWebhook,
  fetchBitrixEmployees,
  fetchBitrixLists,
  getServerBitrixStatus,
  isBitrixConfigured,
  mergeBitrixEmployees,
  pullEquipmentFromBitrix,
  pushWarehouseToBitrix,
  saveBitrixConfig,
  ServerBitrixStatus,
  testBitrixConnection,
} from '../utils/bitrix24';
import { Modal } from './ui/Modal';

interface Bitrix24ModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BitrixConfig;
  onConfigChange: (next: BitrixConfig) => void;
  equipment: Equipment[];
  employees: Employee[];
  issuedItems: IssuedItemTracking[];
  onUpdateEmployees: (next: Employee[]) => void;
  onUpdateEquipment: (next: Equipment[]) => void;
}

const SCOPE_LABELS: Record<string, string> = {
  user: 'Сотрудники',
  department: 'Отделы',
  lists: 'Списки (склад)',
  im: 'Уведомления',
  log: 'Живая лента',
};

export function Bitrix24Modal({
  isOpen,
  onClose,
  config,
  onConfigChange,
  equipment,
  employees,
  issuedItems,
  onUpdateEmployees,
  onUpdateEquipment,
}: Bitrix24ModalProps) {
  const [draft, setDraft] = useState<BitrixConfig>(config);
  const [serverStatus, setServerStatus] = useState<ServerBitrixStatus>({
    serverConfigured: false,
    serverDomain: '',
  });
  const [lists, setLists] = useState<BitrixListSummary[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [pushProgress, setPushProgress] = useState<string>('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(config);
    setFeedback(null);
    getServerBitrixStatus().then((st) => {
      setServerStatus(st);
      if (st.serverConfigured && !config.webhookUrl && !config.useServerEnv) {
        setDraft((prev) => ({
          ...prev,
          useServerEnv: true,
          portalDomain: st.serverDomain || prev.portalDomain,
        }));
      }
    });
    if (isBitrixConfigured(config)) {
      fetchBitrixLists(config)
        .then(setLists)
        .catch(() => {});
    }
  }, [isOpen, config]);

  const persist = (next: BitrixConfig) => {
    setDraft(next);
    saveBitrixConfig(next);
    onConfigChange(next);
  };

  const nowStamp = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  const handleTestAndSave = async () => {
    setBusyAction('test');
    setFeedback(null);
    try {
      const res = await testBitrixConnection(draft);
      const nextDomain = res.portalDomain || serverStatus.serverDomain;
      const portalChanged =
        Boolean(config.portalDomain && nextDomain && config.portalDomain !== nextDomain) ||
        Boolean(
          !draft.useServerEnv &&
            config.webhookUrl &&
            draft.webhookUrl.trim() !== config.webhookUrl.trim()
        );

      let loadedLists: BitrixListSummary[] = portalChanged ? [] : lists;
      try {
        loadedLists = await fetchBitrixLists(draft);
        setLists(loadedLists);
      } catch {
        if (portalChanged) setLists([]);
      }

      let matchedList = portalChanged
        ? undefined
        : loadedLists.find((l) => l.id === draft.listId);
      if (!matchedList) {
        matchedList = loadedLists.find(
          (l) =>
            l.code === 'nou_warehouse_equipment' ||
            l.name.trim().toLowerCase() === 'склад оборудования'
        );
      }

      const next: BitrixConfig = {
        ...draft,
        portalUser: res.portalUser,
        portalDomain: nextDomain,
        grantedScopes: res.grantedScopes,
        listId: matchedList?.id || (portalChanged ? '' : draft.listId),
        listName: matchedList?.name || (portalChanged ? '' : draft.listName),
        lastSyncAt: portalChanged ? '' : draft.lastSyncAt,
        lastSyncSummary: portalChanged ? '' : draft.lastSyncSummary,
      };
      persist(next);
      setFeedback({
        type: 'success',
        text: `Подключено к порталу ${next.portalDomain || 'Битрикс24'} (${next.portalUser})`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Не удалось подключиться к Битрикс24',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateWarehouseList = async () => {
    setBusyAction('create_list');
    setFeedback(null);
    try {
      const created = await ensureBitrixWarehouseList(draft);
      const updatedLists = await fetchBitrixLists(draft).catch(() => lists);
      setLists(updatedLists);
      const next: BitrixConfig = {
        ...draft,
        listId: created.listId,
        listName: created.listName,
      };
      persist(next);
      setFeedback({
        type: 'success',
        text: `Список «${created.listName}» (ID ${created.listId}) готов к работе в Битрикс24`,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Не удалось создать список в Битрикс24 (проверьте право lists)';
      const isPerm =
        msg.toLowerCase().includes('нет прав') ||
        msg.toLowerCase().includes('access') ||
        msg.toLowerCase().includes('denied');
      setFeedback({
        type: 'error',
        text: isPerm
          ? `${msg}. Проверьте на корпоративном Битрикс24: 1) вебхук должен быть создан администратором (или пользователем с правом на «Списки»); 2) в настройках вебхука отмечено право «Списки (lists)».`
          : msg,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncEmployees = async () => {
    setBusyAction('employees');
    setFeedback(null);
    try {
      const incoming = await fetchBitrixEmployees(draft);
      const merged = mergeBitrixEmployees(employees, incoming);
      onUpdateEmployees(merged.employees);
      const summary = `Сотрудники: +${merged.added} новых, обновлено ${merged.updated}`;
      persist({
        ...draft,
        lastSyncAt: nowStamp(),
        lastSyncSummary: summary,
      });
      setFeedback({
        type: 'success',
        text: `Загружено сотрудников из Битрикс24: ${incoming.length} (добавлено ${merged.added}, обновлено ${merged.updated})`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить сотрудников (проверьте право user)',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePushWarehouse = async () => {
    setBusyAction('push');
    setPushProgress('');
    setFeedback(null);
    try {
      let activeConfig = draft;
      if (!activeConfig.listId) {
        const ensured = await ensureBitrixWarehouseList(activeConfig);
        activeConfig = {
          ...activeConfig,
          listId: ensured.listId,
          listName: ensured.listName,
        };
      }
      const res = await pushWarehouseToBitrix(
        activeConfig,
        equipment,
        issuedItems,
        (done, total) => setPushProgress(`${done}/${total}`)
      );
      const summary = `Склад выгружен: ${res.total} поз. (новых ${res.created}, обновл. ${res.updated})`;
      persist({
        ...activeConfig,
        lastSyncAt: nowStamp(),
        lastSyncSummary: summary,
      });
      setFeedback({
        type: 'success',
        text: `Остатки и держатели выгружены в Битрикс24: ${res.total} поз. (обновл. ${res.updated}, новых ${res.created})`,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Ошибка выгрузки склада в Битрикс24';
      const isPerm =
        msg.toLowerCase().includes('нет прав') ||
        msg.toLowerCase().includes('access') ||
        msg.toLowerCase().includes('denied');
      setFeedback({
        type: 'error',
        text: isPerm
          ? `${msg}. Если вы меняли портал — сначала нажмите «Отключить» внизу и подключитесь заново. На корпоративном Битрикс24 вебхук должен создать администратор (с правом «lists» и доступом к Универсальным спискам).`
          : msg,
      });
    } finally {
      setBusyAction(null);
      setPushProgress('');
    }
  };

  const handlePullWarehouse = async () => {
    setBusyAction('pull');
    setFeedback(null);
    try {
      const res = await pullEquipmentFromBitrix(draft, equipment);
      onUpdateEquipment(res.equipment);
      const summary = `Каталог загружен из Битрикс24: +${res.added}, обновл. ${res.updated}`;
      persist({
        ...draft,
        lastSyncAt: nowStamp(),
        lastSyncSummary: summary,
      });
      setFeedback({
        type: 'success',
        text: `Склад обновлён из Битрикс24: добавлено ${res.added}, обновлено ${res.updated}`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить каталог из Битрикс24',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisconnect = () => {
    const empty = clearBitrixConfig();
    setDraft(empty);
    setLists([]);
    onConfigChange(empty);
    setFeedback({
      type: 'success',
      text: 'Подключение к Битрикс24 отключено',
    });
  };

  const configured = isBitrixConfigured(draft);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Интеграция с Битрикс24 Профессионал"
      subtitle="Синхронизация сотрудников, остатков склада в Списках и уведомления при выдаче"
      icon={<Building2 className="w-5 h-5" />}
      size="md"
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          {configured ? (
            <button
              type="button"
              onClick={handleDisconnect}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
            >
              <Unlink className="w-3.5 h-3.5" />
              Отключить
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {feedback && (
          <div
            className={`p-3.5 border rounded-xl text-xs sm:text-sm font-medium flex items-start gap-2.5 ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.type === 'error' ? (
              <CircleAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* 1. Подключение к порталу */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              1. Входящий вебхук портала
            </h3>
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap"
            >
              <span>Где взять вебхук?</span>
              {showHelp ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {showHelp && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-1.5 leading-relaxed">
              <p className="font-semibold text-slate-900">
                Как настроить в Битрикс24 Профессионал:
              </p>
              <p>
                1. В Битрикс24 откройте{' '}
                <strong>Разработчикам → Другое → Входящий вебхук</strong>.
              </p>
              <p>
                2. В правах доступа отметьте: <strong>Пользователи (user)</strong>,{' '}
                <strong>Структура компании (department)</strong>,{' '}
                <strong>Универсальные списки (lists)</strong>,{' '}
                <strong>Чат и уведомления (im)</strong>.
              </p>
              <p>
                3. Сохраните вебхук, скопируйте URL вида{' '}
                <span className="font-mono text-[11px] text-slate-900">
                  https://ваш-портал.bitrix24.ru/rest/1/код/
                </span>{' '}
                и вставьте ниже.
              </p>
            </div>
          )}

          {serverStatus.serverConfigured && (
            <label className="flex items-center gap-2.5 p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-950 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.useServerEnv}
                onChange={(e) =>
                  persist({
                    ...draft,
                    useServerEnv: e.target.checked,
                    portalDomain: e.target.checked
                      ? serverStatus.serverDomain
                      : draft.portalDomain,
                  })
                }
                className="w-4 h-4 rounded border-blue-400 text-blue-700"
              />
              <span>
                Использовать серверный вебхук окружения (
                <strong>{serverStatus.serverDomain || 'настроен'}</strong>)
              </span>
            </label>
          )}

          {!draft.useServerEnv && (
            <div>
              <label
                htmlFor="bitrix-webhook-input"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                URL входящего вебхука
              </label>
              <input
                id="bitrix-webhook-input"
                type="url"
                value={draft.webhookUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  const newDomain = extractDomainFromWebhook(val);
                  const oldDomain =
                    draft.portalDomain || extractDomainFromWebhook(draft.webhookUrl);
                  const domainSwitched = Boolean(
                    oldDomain && newDomain && oldDomain !== newDomain
                  );
                  if (domainSwitched) {
                    setLists([]);
                  }
                  setDraft((prev) => ({
                    ...prev,
                    webhookUrl: val,
                    ...(domainSwitched
                      ? { listId: '', listName: '', portalUser: '', grantedScopes: [] }
                      : {}),
                  }));
                }}
                placeholder="https://company.bitrix24.ru/rest/1/xxxxxxxxxxxxxxxx/"
                className="w-full px-3 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden font-mono"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleTestAndSave}
              disabled={
                busyAction !== null ||
                (!draft.useServerEnv && !draft.webhookUrl.trim())
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {busyAction === 'test' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              Проверить и сохранить
            </button>

            {draft.portalUser && (
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-emerald-700">
                  {draft.portalDomain || 'Портал'}
                </span>
                <span aria-hidden="true"> · </span>
                <span>{draft.portalUser}</span>
              </div>
            )}
          </div>

          {draft.grantedScopes.length > 0 && (
            <div className="text-xs text-slate-500 leading-relaxed">
              Доступные права:{' '}
              <span className="text-slate-800 font-medium">
                {draft.grantedScopes
                  .filter((s) => SCOPE_LABELS[s] || s === 'lists' || s === 'user')
                  .map((s) => SCOPE_LABELS[s] || s)
                  .join(' · ') || draft.grantedScopes.join(' · ')}
              </span>
            </div>
          )}
        </div>

        <hr className="border-slate-200" />

        {/* 2. Сотрудники и Склад */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            2. Сотрудники и общий склад в Битрикс24
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Выгружайте склад в Универсальный список Битрикс24 — сотрудники офиса
            смогут видеть доступное оборудование и остатки прямо в Битрикс24, а
            вы — загружать сотрудников и каталог в приложение.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleSyncEmployees}
              disabled={!configured || busyAction !== null}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {busyAction === 'employees' ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
              ) : (
                <Users className="w-4 h-4 text-blue-700" />
              )}
              Загрузить сотрудников ({employees.length})
            </button>

            <button
              type="button"
              onClick={handleCreateWarehouseList}
              disabled={!configured || busyAction !== null}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {busyAction === 'create_list' ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
              ) : (
                <FolderPlus className="w-4 h-4 text-blue-700" />
              )}
              {draft.listId
                ? 'Обновить структуру списка'
                : 'Создать список «Склад»'}
            </button>
          </div>

          {lists.length > 0 && (
            <div>
              <label
                htmlFor="bitrix-list-select"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Универсальный список склада в Битрикс24
              </label>
              <div className="relative">
                <ListChecks className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  id="bitrix-list-select"
                  value={draft.listId}
                  onChange={(e) => {
                    const selected = lists.find((l) => l.id === e.target.value);
                    persist({
                      ...draft,
                      listId: e.target.value,
                      listName: selected?.name || '',
                    });
                  }}
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden font-medium text-slate-800"
                >
                  <option value="">-- Выберите список --</option>
                  {lists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} (ID {l.id})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handlePushWarehouse}
              disabled={!configured || busyAction !== null}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              {busyAction === 'push' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              {busyAction === 'push' && pushProgress
                ? `Выгружаю (${pushProgress})...`
                : 'Выгрузить склад в Битрикс24'}
            </button>

            <button
              type="button"
              onClick={handlePullWarehouse}
              disabled={!configured || !draft.listId || busyAction !== null}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-300 text-slate-800 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              {busyAction === 'pull' ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
              ) : (
                <Download className="w-4 h-4 text-blue-700" />
              )}
              Загрузить каталог из Битрикс24
            </button>
          </div>
        </div>

        <hr className="border-slate-200" />

        {/* 3. Автоматизация */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-700" />
            Автоматизация при выдаче и возврате
          </h3>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer py-1">
            <input
              type="checkbox"
              checked={draft.autoSyncWarehouse}
              onChange={(e) =>
                persist({ ...draft, autoSyncWarehouse: e.target.checked })
              }
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-blue-700"
            />
            <span>
              Автоматически обновлять остатки в Битрикс24 после каждой выдачи,
              возврата или передачи
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer py-1">
            <input
              type="checkbox"
              checked={draft.notifyEmployeeOnIssue}
              onChange={(e) =>
                persist({ ...draft, notifyEmployeeOnIssue: e.target.checked })
              }
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-blue-700"
            />
            <span>
              Отправлять сотруднику уведомление в Битрикс24 со списком
              выданного оборудования
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer py-1">
            <input
              type="checkbox"
              checked={draft.postToFeed}
              onChange={(e) =>
                persist({ ...draft, postToFeed: e.target.checked })
              }
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-blue-700"
            />
            <span>
              Публиковать сообщение о выдаче в Живую ленту Битрикс24
            </span>
          </label>
        </div>

        {draft.lastSyncAt && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
              {draft.lastSyncSummary || 'Синхронизировано'}
            </span>
            <span className="tabular-nums shrink-0">{draft.lastSyncAt}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}