export type EquipmentStatus = 'available' | 'issued' | 'maintenance' | 'written_off';

export interface Equipment {
  id: number;
  inventoryNumber: string;
  name: string;
  model: string;
  serialNumber: string;
  status: EquipmentStatus;
  quantity: number;
  unit: string;
  isConsumable: boolean;
}

export interface Employee {
  id: number;
  name: string;
  position: string;
  department: string;
  phone: string;
  email: string;
  bitrixId?: number;
}

export interface BitrixConfig {
  webhookUrl: string;
  useServerEnv: boolean;
  listId: string;
  listName: string;
  autoSyncWarehouse: boolean;
  notifyEmployeeOnIssue: boolean;
  postToFeed: boolean;
  lastSyncAt: string;
  lastSyncSummary: string;
  portalUser: string;
  portalDomain: string;
  grantedScopes: string[];
}

export interface BitrixListSummary {
  id: string;
  name: string;
  code: string;
}

export type HistoryAction = 'Выдача' | 'Возврат' | 'Поступление' | 'Списание';

export interface HistoryRecord {
  id: number;
  equipmentId: number;
  inventoryNumber: string;
  equipmentName: string;
  employeeName: string;
  action: HistoryAction;
  quantity: number;
  date: string;
  note?: string;
}

export interface IssuedItemTracking {
  equipmentId: number;
  inventoryNumber: string;
  equipmentName: string;
  model: string;
  serialNumber: string;
  employeeName: string;
  issuedQuantity: number;
  lastIssuedDate: string;
}

export type ActiveTab =
  | 'main'
  | 'equipment'
  | 'employees'
  | 'issued'
  | 'history'
  | 'settings';

export type ExportType = 'equipment' | 'employees' | 'history' | 'history_period';

export type ReturnCondition = 'ok' | 'maintenance' | 'written_off';

export interface BatchIssuePayloadItem {
  equipmentId: number;
  employeeName: string;
  quantity: number;
  note: string;
}

export interface BatchReturnPayloadItem {
  equipmentId: number;
  employeeName: string;
  quantity: number;
  note: string;
  condition?: ReturnCondition;
}

export interface TransferPayload {
  equipmentId: number;
  fromEmployeeName: string;
  toEmployeeName: string;
  quantity: number;
  note?: string;
}

export interface BackupData {
  timestamp?: string;
  created?: string;
  app?: string;
  version?: number;
  equipment: Equipment[];
  employees: Employee[];
  history: HistoryRecord[];
}