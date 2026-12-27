import React, { useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Check, CircleAlert, LogOut } from 'lucide-react';
import {
  ActiveTab,
  BackupData,
  BatchIssuePayloadItem,
  BatchReturnPayloadItem,
  BitrixConfig,
  Employee,
  Equipment,
  ExportType,
  HistoryRecord,
  IssuedItemTracking,
  TransferPayload,
} from './types';
import {
  getCurrentlyIssuedItems,
  loadEmployees,
  loadEquipment,
  loadHistory,
  resetAllToDefaults,
  saveEmployees,
  saveEquipment,
  saveHistory,
} from './utils/storage';
import {
  ensureBitrixWarehouseList,
  fetchBitrixEmployees,
  getServerBitrixStatus,
  isBitrixConfigured,
  loadBitrixConfig,
  mergeBitrixEmployees,
  notifyBitrixOnIssue,
  pushWarehouseToBitrix,
  saveBitrixConfig,
} from './utils/bitrix24';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { DashboardTiles } from './components/DashboardTiles';
import { IssuedEquipmentView } from './components/IssuedEquipmentView';
import { EquipmentTable } from './components/EquipmentTable';
import { EmployeesView } from './components/EmployeesView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { IssueModal } from './components/IssueModal';
import { AddEditEquipmentModal } from './components/AddEditEquipmentModal';
import { AddEmployeeModal } from './components/AddEmployeeModal';
import { CsvImportModal } from './components/CsvImportModal';
import { ExportModal } from './components/ExportModal';
import { ArchiveHistoryModal } from './components/ArchiveHistoryModal';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { Bitrix24Modal } from './components/Bitrix24Modal';
import { PostIssueModal, PostIssueSummary } from './components/PostIssueModal';
import { ReturnItemModal } from './components/ReturnItemModal';
import { ConfirmDialog } from './components/ui/ConfirmDialog';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('main');
  const [equipment, setEquipment] = useState<Equipment[]>(() => loadEquipment());
  const [employees, setEmployees] = useState<Employee[]>(() => loadEmployees());
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistory());
  const [bitrixConfig, setBitrixConfig] = useState<BitrixConfig>(() =>
    loadBitrixConfig()
  );
  const [isBitrixOpen, setIsBitrixOpen] = useState(false);
  const [isBitrixSyncing, setIsBitrixSyncing] = useState(false);
  const [bitrixToast, setBitrixToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [postIssueSummary, setPostIssueSummary] =
    useState<PostIssueSummary | null>(null);

  const issuedItems = getCurrentlyIssuedItems(history, equipment);

  useEffect(() => {
    saveEquipment(equipment);
  }, [equipment]);

  useEffect(() => {
    saveEmployees(employees);
  }, [employees]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    getServerBitrixStatus().then((st) => {
      if (st.serverConfigured) {
        setBitrixConfig((prev) => {
          if (prev.useServerEnv || prev.webhookUrl) return prev;
          const next = {
            ...prev,
            useServerEnv: true,
            portalDomain: st.serverDomain || prev.portalDomain,
          };
          saveBitrixConfig(next);
          return next;
        });
      }
    });
  }, []);

  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [issueEmployeeId, setIssueEmployeeId] = useState<number | null>(null);

  const [initialEmployeeFilter, setInitialEmployeeFilter] = useState<
    string | null
  >(null);
  const [returnModalState, setReturnModalState] = useState<{
    item: IssuedItemTracking;
    initialQuantity?: number;
  } | null>(null);

  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(
    null
  );

  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportType, setExportType] = useState<ExportType>('equipment');
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [isExited, setIsExited] = useState(false);

  const [noticeModal, setNoticeModal] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const [navStack, setNavStack] = useState<ActiveTab[]>(['main']);

  const navigateToTab = (tab: ActiveTab) => {
    if (tab !== activeTab) {
      setNavStack((prev) => [...prev, tab]);
      setActiveTab(tab);
    }
  };

  const handleGoBack = () => {
    if (returnModalState) {
      setReturnModalState(null);
      return;
    }
    if (postIssueSummary) {
      setPostIssueSummary(null);
      return;
    }
    if (isBitrixOpen) {
      setIsBitrixOpen(false);
      return;
    }
    if (noticeModal) {
      setNoticeModal(null);
      return;
    }
    if (isExitConfirmOpen) {
      setIsExitConfirmOpen(false);
      return;
    }
    if (isIssueOpen) {
      setIsIssueOpen(false);
      setIssueEmployeeId(null);
      return;
    }
    if (isAddEditOpen) {
      setIsAddEditOpen(false);
      setEditingEquipment(null);
      return;
    }
    if (isAddEmployeeOpen) {
      setIsAddEmployeeOpen(false);
      setEditingEmployee(null);
      return;
    }
    if (isImportOpen) {
      setIsImportOpen(false);
      return;
    }
    if (isExportOpen) {
      setIsExportOpen(false);
      return;
    }
    if (isArchiveOpen) {
      setIsArchiveOpen(false);
      return;
    }
    if (activeTab !== 'main') {
      if (navStack.length > 1) {
        const next = [...navStack];
        next.pop();
        const prevTab = next[next.length - 1] || 'main';
        setNavStack(next);
        setActiveTab(prevTab);
      } else {
        setActiveTab('main');
      }
      return;
    }
    setIsExitConfirmOpen(true);
  };

  const handleConfirmExit = async () => {
    setIsExitConfirmOpen(false);
    try {
      await CapacitorApp.exitApp();
    } catch {
      try {
        window.close();
      } catch {
        // fallback handled by exited screen
      }
      setIsExited(true);
    }
  };

  const backHandlerRef = useRef(handleGoBack);
  backHandlerRef.current = handleGoBack;

  useEffect(() => {
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    try {
      CapacitorApp.addListener('backButton', () => {
        backHandlerRef.current();
      })
        .then((handle) => {
          listenerHandle = handle;
        })
        .catch(() => {});
    } catch {
      // web fallback
    }

    const onPopState = (e: PopStateEvent) => {
      e.preventDefault();
      backHandlerRef.current();
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      listenerHandle?.remove();
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  useEffect(() => {
    const hasModal =
      isIssueOpen ||
      isBitrixOpen ||
      !!returnModalState ||
      !!postIssueSummary ||
      isAddEditOpen ||
      isAddEmployeeOpen ||
      isImportOpen ||
      isExportOpen ||
      isArchiveOpen ||
      isExitConfirmOpen;
    try {
      window.history.pushState({ tab: activeTab, modal: hasModal }, '');
    } catch {
      // ignore history errors in sandboxed iframes
    }
  }, [
    activeTab,
    isIssueOpen,
    isBitrixOpen,
    returnModalState,
    postIssueSummary,
    isAddEditOpen,
    isAddEmployeeOpen,
    isImportOpen,
    isExportOpen,
    isArchiveOpen,
    isExitConfirmOpen,
  ]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setBitrixToast({ text, type });
    setTimeout(() => setBitrixToast(null), 4500);
  };

  const nowHumanStamp = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  const handleSyncBitrixEmployees = async () => {
    if (!isBitrixConfigured(bitrixConfig)) {
      setIsBitrixOpen(true);
      return;
    }
    setIsBitrixSyncing(true);
    try {
      const incoming = await fetchBitrixEmployees(bitrixConfig);
      const merged = mergeBitrixEmployees(employees, incoming);
      setEmployees(merged.employees);
      const nextCfg: BitrixConfig = {
        ...bitrixConfig,
        lastSyncAt: nowHumanStamp(),
        lastSyncSummary: `Сотрудники: +${merged.added}, обновл. ${merged.updated}`,
      };
      setBitrixConfig(nextCfg);
      saveBitrixConfig(nextCfg);
      showToast(
        `Сотрудники из Битрикс24 обновлены: всего ${incoming.length} (добавлено ${merged.added})`
      );
    } catch (err: unknown) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Ошибка синхронизации сотрудников с Битрикс24',
        'error'
      );
    } finally {
      setIsBitrixSyncing(false);
    }
  };

  const handleSyncBitrixWarehouse = async (
    targetEquip: Equipment[] = equipment,
    targetHistory: HistoryRecord[] = history,
    silent = false
  ) => {
    if (!isBitrixConfigured(bitrixConfig)) {
      if (!silent) setIsBitrixOpen(true);
      return;
    }
    if (!silent) setIsBitrixSyncing(true);
    try {
      let activeCfg = bitrixConfig;
      if (!activeCfg.listId) {
        const ensured = await ensureBitrixWarehouseList(activeCfg);
        activeCfg = {
          ...activeCfg,
          listId: ensured.listId,
          listName: ensured.listName,
        };
      }
      const nextIssued = getCurrentlyIssuedItems(targetHistory, targetEquip);
      const res = await pushWarehouseToBitrix(
        activeCfg,
        targetEquip,
        nextIssued
      );
      const nextCfg: BitrixConfig = {
        ...activeCfg,
        lastSyncAt: nowHumanStamp(),
        lastSyncSummary: `Склад выгружен: ${res.total} поз.`,
      };
      setBitrixConfig(nextCfg);
      saveBitrixConfig(nextCfg);
      if (!silent) {
        showToast(
          `Склад выгружен в Битрикс24: ${res.total} поз. (новых ${res.created}, обновл. ${res.updated})`
        );
      }
    } catch (err: unknown) {
      if (!silent) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Не удалось выгрузить склад в Битрикс24',
          'error'
        );
      }
    } finally {
      if (!silent) setIsBitrixSyncing(false);
    }
  };

  const formatTimestamp = () => {
    const now = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`;
  };

  const getNextEquipmentId = () =>
    equipment.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;

  const getNextEmployeeId = () =>
    employees.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;

  const handleBatchIssue = (items: BatchIssuePayloadItem[]) => {
    if (!items || items.length === 0) return;

    const nextEquip = equipment.map((e) => {
      const payload = items.find((p) => p.equipmentId === e.id);
      if (!payload) return e;
      const remaining = Math.max(0, e.quantity - payload.quantity);
      return {
        ...e,
        quantity: remaining,
        status: remaining === 0 ? ('issued' as const) : e.status,
      };
    });
    setEquipment(nextEquip);

    const timestamp = formatTimestamp();
    const newRecords: HistoryRecord[] = items.map((payload, idx) => {
      const eq = equipment.find((e) => e.id === payload.equipmentId);
      return {
        id: Date.now() + idx,
        equipmentId: payload.equipmentId,
        inventoryNumber: eq ? eq.inventoryNumber : 'Б/Н',
        equipmentName: eq ? eq.name : 'Оборудование',
        employeeName: payload.employeeName,
        action: 'Выдача',
        quantity: payload.quantity,
        date: timestamp,
        note: payload.note || undefined,
      };
    });

    const nextHistory = [...newRecords, ...history];
    setHistory(nextHistory);

    const recipientName = items[0].employeeName;
    const recipientEmp: Employee = employees.find(
      (e) => e.name === recipientName
    ) || {
      id: 0,
      name: recipientName,
      position: '',
      department: '',
      phone: '',
      email: '',
    };

    const bitrixEnabled = isBitrixConfigured(bitrixConfig);
    setPostIssueSummary({
      employee: recipientEmp,
      items,
      bitrixStatus: bitrixEnabled ? 'pending' : 'off',
      bitrixText: bitrixEnabled
        ? 'Синхронизация с Битрикс24...'
        : '',
    });

    if (bitrixEnabled) {
      (async () => {
        const parts: string[] = [];
        let hasErr = false;

        try {
          const notifyRes = await notifyBitrixOnIssue(
            bitrixConfig,
            recipientEmp,
            items,
            nextEquip
          );
          if (notifyRes.notified) parts.push('уведомление отправлено');
          if (notifyRes.postedToFeed) parts.push('опубликовано в ленте');
          if (notifyRes.warning) {
            hasErr = true;
            parts.push(notifyRes.warning);
          }
        } catch (err: unknown) {
          hasErr = true;
          parts.push(
            err instanceof Error ? err.message : 'ошибка уведомления'
          );
        }

        if (bitrixConfig.autoSyncWarehouse && bitrixConfig.listId) {
          try {
            const nextIssued = getCurrentlyIssuedItems(nextHistory, nextEquip);
            await pushWarehouseToBitrix(bitrixConfig, nextEquip, nextIssued);
            const updatedCfg: BitrixConfig = {
              ...bitrixConfig,
              lastSyncAt: nowHumanStamp(),
              lastSyncSummary: `Склад обновлён после выдачи (${nextEquip.length} поз.)`,
            };
            setBitrixConfig(updatedCfg);
            saveBitrixConfig(updatedCfg);
            parts.push('склад в Битрикс24 обновлён');
          } catch (err: unknown) {
            hasErr = true;
            parts.push(
              err instanceof Error ? err.message : 'ошибка обновления списка'
            );
          }
        }

        setPostIssueSummary((prev) =>
          prev
            ? {
                ...prev,
                bitrixStatus: hasErr ? 'error' : 'done',
                bitrixText:
                  parts.length > 0
                    ? `Битрикс24: ${parts.join(' · ')}`
                    : 'Битрикс24 подключён',
              }
            : null
        );
      })();
    }
  };

  const handleBatchReturn = (items: BatchReturnPayloadItem[]) => {
    if (!items || items.length === 0) return;

    const nextEquip = [...equipment];
    for (const payload of items) {
      const condition = payload.condition || 'ok';
      const idx = nextEquip.findIndex((e) => e.id === payload.equipmentId);
      if (idx !== -1) {
        if (condition === 'written_off') {
          nextEquip[idx] = {
            ...nextEquip[idx],
            status:
              nextEquip[idx].quantity === 0
                ? 'written_off'
                : nextEquip[idx].status,
          };
        } else if (condition === 'maintenance') {
          nextEquip[idx] = {
            ...nextEquip[idx],
            quantity: nextEquip[idx].quantity + payload.quantity,
            status: 'maintenance',
          };
        } else {
          nextEquip[idx] = {
            ...nextEquip[idx],
            quantity: nextEquip[idx].quantity + payload.quantity,
            status: 'available',
          };
        }
      } else if (condition !== 'written_off') {
        const tracked = issuedItems.find(
          (it) => it.equipmentId === payload.equipmentId
        );
        const histMatch = history.find(
          (h) =>
            h.equipmentId === payload.equipmentId && h.action === 'Выдача'
        );
        nextEquip.push({
          id: payload.equipmentId,
          inventoryNumber:
            tracked?.inventoryNumber || histMatch?.inventoryNumber || 'Б/Н',
          name:
            tracked?.equipmentName ||
            histMatch?.equipmentName ||
            'Оборудование',
          model: tracked?.model || '',
          serialNumber: tracked?.serialNumber || '',
          status: condition === 'maintenance' ? 'maintenance' : 'available',
          quantity: payload.quantity,
          unit: 'шт',
          isConsumable: false,
        });
      }
    }
    setEquipment(nextEquip);

    const timestamp = formatTimestamp();
    const newRecords: HistoryRecord[] = items.map((payload, idx) => {
      const condition = payload.condition || 'ok';
      const eq = equipment.find((e) => e.id === payload.equipmentId);
      const tracked = issuedItems.find(
        (it) => it.equipmentId === payload.equipmentId
      );
      const conditionPrefix =
        condition === 'maintenance'
          ? '[В ремонт]'
          : condition === 'written_off'
            ? '[Списано]'
            : '';
      const combinedNote = [conditionPrefix, payload.note]
        .filter(Boolean)
        .join(' ')
        .trim();

      return {
        id: Date.now() + idx,
        equipmentId: payload.equipmentId,
        inventoryNumber:
          eq?.inventoryNumber || tracked?.inventoryNumber || 'Б/Н',
        equipmentName: eq?.name || tracked?.equipmentName || 'Оборудование',
        employeeName: payload.employeeName,
        action: condition === 'written_off' ? 'Списание' : 'Возврат',
        quantity: payload.quantity,
        date: timestamp,
        note: combinedNote || undefined,
      };
    });

    const nextHistory = [...newRecords, ...history];
    setHistory(nextHistory);

    if (
      isBitrixConfigured(bitrixConfig) &&
      bitrixConfig.autoSyncWarehouse &&
      bitrixConfig.listId
    ) {
      handleSyncBitrixWarehouse(nextEquip, nextHistory, true);
    }
  };

  const handleRequestReturnItem = (
    item: IssuedItemTracking,
    initialQuantity?: number
  ) => {
    if (item.issuedQuantity > 1) {
      setReturnModalState({ item, initialQuantity });
      return;
    }
    handleBatchReturn([
      {
        equipmentId: item.equipmentId,
        employeeName: item.employeeName,
        quantity: item.issuedQuantity,
        note: 'Приёмка на склад',
        condition: 'ok',
      },
    ]);
  };

  const handleTransferItem = (payload: TransferPayload) => {
    const eq = equipment.find((e) => e.id === payload.equipmentId);
    const tracked = issuedItems.find(
      (it) =>
        it.equipmentId === payload.equipmentId &&
        it.employeeName === payload.fromEmployeeName
    );
    const inv = eq?.inventoryNumber || tracked?.inventoryNumber || 'Б/Н';
    const eqName = eq?.name || tracked?.equipmentName || 'Оборудование';
    const timestamp = formatTimestamp();
    const extraNote = payload.note ? ` (${payload.note})` : '';

    const returnRecord: HistoryRecord = {
      id: Date.now(),
      equipmentId: payload.equipmentId,
      inventoryNumber: inv,
      equipmentName: eqName,
      employeeName: payload.fromEmployeeName,
      action: 'Возврат',
      quantity: payload.quantity,
      date: timestamp,
      note: `Передача коллеге → ${payload.toEmployeeName}${extraNote}`,
    };

    const issueRecord: HistoryRecord = {
      id: Date.now() + 1,
      equipmentId: payload.equipmentId,
      inventoryNumber: inv,
      equipmentName: eqName,
      employeeName: payload.toEmployeeName,
      action: 'Выдача',
      quantity: payload.quantity,
      date: timestamp,
      note: `Принято от ${payload.fromEmployeeName}${extraNote}`,
    };

    const nextHistory = [issueRecord, returnRecord, ...history];
    setHistory(nextHistory);

    if (
      isBitrixConfigured(bitrixConfig) &&
      bitrixConfig.autoSyncWarehouse &&
      bitrixConfig.listId
    ) {
      handleSyncBitrixWarehouse(equipment, nextHistory, true);
    }
  };

  const handleSaveEquipment = (
    itemData: Omit<Equipment, 'id'>,
    editId?: number
  ) => {
    let nextEquip: Equipment[];
    let nextHistory = history;

    if (editId) {
      nextEquip = equipment.map((e) =>
        e.id === editId ? { ...itemData, id: editId } : e
      );
      setEquipment(nextEquip);
    } else {
      const created: Equipment = { ...itemData, id: getNextEquipmentId() };
      nextEquip = [created, ...equipment];
      setEquipment(nextEquip);
      const record: HistoryRecord = {
        id: Date.now(),
        equipmentId: created.id,
        inventoryNumber: created.inventoryNumber,
        equipmentName: created.name,
        employeeName: 'Склад (Поступление)',
        action: 'Поступление',
        quantity: created.quantity,
        date: formatTimestamp(),
        note: 'Оприходование в базу данных',
      };
      nextHistory = [record, ...history];
      setHistory(nextHistory);
    }

    if (
      isBitrixConfigured(bitrixConfig) &&
      bitrixConfig.autoSyncWarehouse &&
      bitrixConfig.listId
    ) {
      handleSyncBitrixWarehouse(nextEquip, nextHistory, true);
    }
  };

  const handleDeleteEquipment = (id: number) => {
    const activeIssued = issuedItems.find(
      (it) => it.equipmentId === id && it.issuedQuantity > 0
    );
    if (activeIssued) {
      setNoticeModal({
        title: 'Удаление невозможно',
        message: `Нельзя удалить оборудование "${activeIssued.equipmentName}" (инв. № ${activeIssued.inventoryNumber}). Оно числится за сотрудником: ${activeIssued.employeeName} — ${activeIssued.issuedQuantity} шт. Сначала оформите возврат этого оборудования на склад, а затем удалите его из базы.`,
      });
      return;
    }
    setEquipment((prev) => prev.filter((e) => e.id !== id));
  };

  const handleDeleteAllEquipment = () => {
    if (issuedItems.length > 0) {
      const totalIssued = issuedItems.reduce(
        (sum, it) => sum + it.issuedQuantity,
        0
      );
      setNoticeModal({
        title: 'Очистка базы невозможна',
        message: `Нельзя удалить всё оборудование, пока есть позиции, числящиеся за сотрудниками. Сейчас выдано: ${issuedItems.length} позиций (${totalIssued} шт.). Сначала оформите возврат всех выданных позиций на склад.`,
      });
      return;
    }
    setEquipment([]);
  };

  const handleSaveEmployee = (
    empData: Omit<Employee, 'id'>,
    editId?: number
  ) => {
    if (editId) {
      setEmployees((prev) =>
        prev.map((e) => (e.id === editId ? { ...empData, id: editId } : e))
      );
    } else {
      const created: Employee = { ...empData, id: getNextEmployeeId() };
      setEmployees((prev) => [...prev, created]);
    }
  };

  const handleDeleteEmployee = (id: number) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  const handleImportEquipment = (
    importedItems: Equipment[],
    overwrite: boolean
  ) => {
    const maxId = equipment.reduce(
      (max, item) => Math.max(max, item.id || 0),
      0
    );
    const normalized = importedItems.map((item, idx) => ({
      ...item,
      id: maxId + 1 + idx,
    }));

    setEquipment(overwrite ? normalized : (prev) => [...prev, ...normalized]);

    const record: HistoryRecord = {
      id: Date.now(),
      equipmentId: normalized[0]?.id || 0,
      inventoryNumber: 'CSV-ИМПОРТ',
      equipmentName: `Пакетный импорт: ${normalized.length} позиций`,
      employeeName: 'Администратор системы',
      action: 'Поступление',
      quantity: normalized.reduce((s, item) => s + item.quantity, 0),
      date: formatTimestamp(),
      note: overwrite ? 'Полная перезапись базы из CSV' : 'Импорт из файла CSV',
    };
    setHistory((prev) => [record, ...prev]);
  };

  const handleArchiveHistory = (archivedIds: number[]) => {
    const idSet = new Set(archivedIds);
    setHistory((prev) => prev.filter((h) => !idSet.has(h.id)));
  };

  const handleRestoreBackup = (data: BackupData) => {
    setEquipment(data.equipment);
    setEmployees(data.employees);
    setHistory(data.history);
  };

  const handleResetToDefaults = () => {
    resetAllToDefaults();
    setEquipment(loadEquipment());
    setEmployees(loadEmployees());
    setHistory(loadHistory());
  };

  if (isExited) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 selection:bg-blue-100 selection:text-blue-900">
        <div className="max-w-md w-full bg-white rounded-2xl p-6 sm:p-8 text-center shadow-2xl border border-slate-200 space-y-4">
          <div className="w-14 h-14 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
            <LogOut className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Приложение закрыто
            </h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Работа с системой учёта оборудования завершена. Все ваши данные
              надёжно сохранены в локальной базе устройства.
            </p>
          </div>
          <div className="pt-2">
            <button
              id="btn-reopen-app"
              type="button"
              onClick={() => setIsExited(false)}
              className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              Возобновить работу
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-800 antialiased selection:bg-blue-100 selection:text-blue-900">
      <Header
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        equipment={equipment}
        employees={employees}
        issuedItems={issuedItems}
        onGoBack={handleGoBack}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 md:pb-8">
        {bitrixToast && (
          <div
            className={`mb-4 p-3.5 border rounded-2xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2 shadow-xs ${
              bitrixToast.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {bitrixToast.type === 'error' ? (
                <CircleAlert className="w-4 h-4 text-red-600 shrink-0" />
              ) : (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>{bitrixToast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBitrixToast(null)}
              className="text-xs font-semibold hover:underline cursor-pointer shrink-0"
            >
              Скрыть
            </button>
          </div>
        )}

        {activeTab === 'main' && (
          <DashboardTiles
            issuedItems={issuedItems}
            onOpenIssueModal={() => setIsIssueOpen(true)}
            onOpenEmployeeInIssued={(employeeName) => {
              setInitialEmployeeFilter(employeeName);
              navigateToTab('issued');
            }}
            onNavigateToTab={navigateToTab}
          />
        )}

        {activeTab === 'issued' && (
          <IssuedEquipmentView
            equipment={equipment}
            employees={employees}
            issuedItems={issuedItems}
            onBatchReturn={handleBatchReturn}
            onTransferItem={handleTransferItem}
            onOpenReturnModal={handleRequestReturnItem}
            initialEmployeeFilter={initialEmployeeFilter}
            onClearInitialEmployeeFilter={() => setInitialEmployeeFilter(null)}
          />
        )}

        {activeTab === 'equipment' && (
          <EquipmentTable
            equipment={equipment}
            issuedItems={issuedItems}
            onOpenAddModal={() => {
              setEditingEquipment(null);
              setIsAddEditOpen(true);
            }}
            onEditEquipment={(item) => {
              setEditingEquipment(item);
              setIsAddEditOpen(true);
            }}
            onDeleteEquipment={handleDeleteEquipment}
            onOpenImportModal={() => setIsImportOpen(true)}
            onOpenExportModal={() => {
              setExportType('equipment');
              setIsExportOpen(true);
            }}
          />
        )}

        {activeTab === 'employees' && (
          <EmployeesView
            employees={employees}
            isBitrixConnected={isBitrixConfigured(bitrixConfig)}
            isBitrixSyncing={isBitrixSyncing}
            onSyncBitrixEmployees={handleSyncBitrixEmployees}
            onOpenBitrixModal={() => setIsBitrixOpen(true)}
            onOpenAddEmployee={() => {
              setEditingEmployee(null);
              setIsAddEmployeeOpen(true);
            }}
            onEditEmployee={(emp) => {
              setEditingEmployee(emp);
              setIsAddEmployeeOpen(true);
            }}
            onDeleteEmployee={handleDeleteEmployee}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            onOpenExportModal={() => {
              setExportType('history');
              setIsExportOpen(true);
            }}
            onOpenArchiveModal={() => setIsArchiveOpen(true)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            equipment={equipment}
            employees={employees}
            history={history}
            bitrixConfig={bitrixConfig}
            onOpenBitrixModal={() => setIsBitrixOpen(true)}
            onNavigateToTab={navigateToTab}
            onDeleteAllEquipment={handleDeleteAllEquipment}
            onRestoreBackup={handleRestoreBackup}
            onResetToDefaults={handleResetToDefaults}
            onOpenExitModal={() => setIsExitConfirmOpen(true)}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        issuedCount={issuedItems.length}
      />

      <IssueModal
        isOpen={isIssueOpen}
        onClose={() => {
          setIsIssueOpen(false);
          setIssueEmployeeId(null);
        }}
        equipment={equipment}
        employees={employees}
        onBatchIssue={handleBatchIssue}
        onOpenAddEmployee={() => {
          setIsIssueOpen(false);
          setEditingEmployee(null);
          setIsAddEmployeeOpen(true);
        }}
        preselectedEmployeeId={issueEmployeeId}
      />

      <AddEditEquipmentModal
        isOpen={isAddEditOpen}
        onClose={() => {
          setIsAddEditOpen(false);
          setEditingEquipment(null);
        }}
        onSave={handleSaveEquipment}
        editingItem={editingEquipment}
      />

      <AddEmployeeModal
        isOpen={isAddEmployeeOpen}
        onClose={() => {
          setIsAddEmployeeOpen(false);
          setEditingEmployee(null);
        }}
        onSave={handleSaveEmployee}
        editingEmployee={editingEmployee}
      />

      <CsvImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportEquipment={handleImportEquipment}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        equipment={equipment}
        employees={employees}
        history={history}
        initialType={exportType}
      />

      <ArchiveHistoryModal
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        history={history}
        onArchiveConfirm={handleArchiveHistory}
      />

      <ExitConfirmModal
        isOpen={isExitConfirmOpen}
        onClose={() => setIsExitConfirmOpen(false)}
        onConfirmExit={handleConfirmExit}
      />

      <Bitrix24Modal
        isOpen={isBitrixOpen}
        onClose={() => setIsBitrixOpen(false)}
        config={bitrixConfig}
        onConfigChange={setBitrixConfig}
        equipment={equipment}
        employees={employees}
        issuedItems={issuedItems}
        onUpdateEmployees={setEmployees}
        onUpdateEquipment={setEquipment}
      />

      <ReturnItemModal
        item={returnModalState?.item || null}
        unit={
          returnModalState
            ? equipment.find((e) => e.id === returnModalState.item.equipmentId)
                ?.unit || 'шт'
            : 'шт'
        }
        initialQuantity={returnModalState?.initialQuantity}
        onClose={() => setReturnModalState(null)}
        onConfirm={(payload) => {
          handleBatchReturn([payload]);
          const maxQty = returnModalState?.item.issuedQuantity || payload.quantity;
          const remaining = Math.max(0, maxQty - payload.quantity);
          if (remaining > 0) {
            showToast(
              `Принято ${payload.quantity} шт. · На руках осталось ${remaining} шт.`
            );
          }
        }}
      />

      <PostIssueModal
        summary={postIssueSummary}
        equipment={equipment}
        issuedItems={issuedItems}
        onClose={() => setPostIssueSummary(null)}
      />

      <ConfirmDialog
        isOpen={!!noticeModal}
        onClose={() => setNoticeModal(null)}
        onConfirm={() => setNoticeModal(null)}
        title={noticeModal?.title || ''}
        description={noticeModal?.message || ''}
        icon={<CircleAlert className="w-6 h-6" />}
        confirmText="Понятно"
        variant="danger"
        hideCancel
      />
    </div>
  );
}

export default App;