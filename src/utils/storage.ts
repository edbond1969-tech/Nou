import { Equipment, Employee, HistoryRecord, IssuedItemTracking } from '../types';
import {
  INITIAL_EQUIPMENT,
  INITIAL_EMPLOYEES,
  INITIAL_HISTORY,
} from '../data/initialData';

const EQUIPMENT_KEY = 'inventory_equipment_v1';
const EMPLOYEES_KEY = 'inventory_employees_v1';
const HISTORY_KEY = 'inventory_history_v1';

export function loadEquipment(): Equipment[] {
  try {
    const raw = localStorage.getItem(EQUIPMENT_KEY);
    if (!raw) {
      localStorage.setItem(EQUIPMENT_KEY, JSON.stringify(INITIAL_EQUIPMENT));
      return INITIAL_EQUIPMENT;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load equipment from localStorage', e);
    return INITIAL_EQUIPMENT;
  }
}

export function saveEquipment(equipment: Equipment[]): void {
  localStorage.setItem(EQUIPMENT_KEY, JSON.stringify(equipment));
}

export function loadEmployees(): Employee[] {
  try {
    const raw = localStorage.getItem(EMPLOYEES_KEY);
    if (!raw) {
      localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(INITIAL_EMPLOYEES));
      return INITIAL_EMPLOYEES;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load employees from localStorage', e);
    return INITIAL_EMPLOYEES;
  }
}

export function saveEmployees(employees: Employee[]): void {
  localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
}

export function loadHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(INITIAL_HISTORY));
      return INITIAL_HISTORY;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load history from localStorage', e);
    return INITIAL_HISTORY;
  }
}

export function saveHistory(history: HistoryRecord[]): void {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function getDaysOnHand(dateStr: string): number {
  if (!dateStr) return 0;
  const iso = dateStr.replace(' ', 'T');
  const parsed = new Date(iso);
  if (isNaN(parsed.getTime())) return 0;
  const diffMs = Date.now() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function getCurrentlyIssuedItems(
  history: HistoryRecord[],
  equipmentList: Equipment[] = []
): IssuedItemTracking[] {
  const map = new Map<
    string,
    {
      equipmentId: number;
      inventoryNumber: string;
      equipmentName: string;
      employeeName: string;
      balance: number;
      lastDate: string;
    }
  >();

  const sorted = [...history].sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    return dateCmp !== 0 ? dateCmp : a.id - b.id;
  });

  for (const h of sorted) {
    const matchedEquip =
      (typeof h.equipmentId === 'number' && h.equipmentId > 0
        ? equipmentList.find((eq) => eq.id === h.equipmentId)
        : undefined) ||
      (h.inventoryNumber &&
      h.inventoryNumber !== 'Б/Н' &&
      h.inventoryNumber !== 'нет'
        ? equipmentList.find((eq) => eq.inventoryNumber === h.inventoryNumber)
        : undefined);

    let itemKey: string;
    if (matchedEquip) {
      itemKey = `id-${matchedEquip.id}`;
    } else if (
      h.inventoryNumber &&
      h.inventoryNumber !== 'Б/Н' &&
      h.inventoryNumber !== 'нет'
    ) {
      itemKey = `inv-${h.inventoryNumber}::name-${h.equipmentName}`;
    } else {
      itemKey = `name-${h.equipmentName}::emp-${h.employeeName}`;
    }

    const key = `${itemKey}:::${h.employeeName}`;

    const entry = map.get(key) || {
      equipmentId: matchedEquip ? matchedEquip.id : h.equipmentId || 0,
      inventoryNumber: matchedEquip
        ? matchedEquip.inventoryNumber
        : h.inventoryNumber,
      equipmentName: matchedEquip ? matchedEquip.name : h.equipmentName,
      employeeName: h.employeeName,
      balance: 0,
      lastDate: h.date,
    };

    if (h.action === 'Выдача') {
      entry.balance += h.quantity;
      entry.lastDate = h.date;
    } else if (h.action === 'Возврат' || h.action === 'Списание') {
      entry.balance = Math.max(0, entry.balance - h.quantity);
    }

    map.set(key, entry);
  }

  const result: IssuedItemTracking[] = [];
  map.forEach((v) => {
    if (v.balance > 0) {
      const equip = equipmentList.find((e) => e.id === v.equipmentId);
      result.push({
        equipmentId: v.equipmentId,
        inventoryNumber: equip ? equip.inventoryNumber : v.inventoryNumber,
        equipmentName: equip ? equip.name : v.equipmentName,
        model: equip ? equip.model : '',
        serialNumber: equip ? equip.serialNumber : '',
        employeeName: v.employeeName,
        issuedQuantity: v.balance,
        lastIssuedDate: v.lastDate,
      });
    }
  });

  return result;
}

export function resetAllToDefaults(): void {
  localStorage.setItem(EQUIPMENT_KEY, JSON.stringify(INITIAL_EQUIPMENT));
  localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(INITIAL_EMPLOYEES));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(INITIAL_HISTORY));
}