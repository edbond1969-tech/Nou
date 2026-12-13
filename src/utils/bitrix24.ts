import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
  BatchIssuePayloadItem,
  BitrixConfig,
  BitrixListSummary,
  Employee,
  Equipment,
  IssuedItemTracking,
} from '../types';

const BITRIX_CONFIG_KEY = 'inventory_bitrix24_config_v1';

export const DEFAULT_BITRIX_CONFIG: BitrixConfig = {
  webhookUrl: '',
  useServerEnv: false,
  listId: '',
  listName: '',
  autoSyncWarehouse: true,
  notifyEmployeeOnIssue: true,
  postToFeed: false,
  lastSyncAt: '',
  lastSyncSummary: '',
  portalUser: '',
  portalDomain: '',
  grantedScopes: [],
};

export function loadBitrixConfig(): BitrixConfig {
  try {
    const raw = localStorage.getItem(BITRIX_CONFIG_KEY);
    if (!raw) return DEFAULT_BITRIX_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BitrixConfig>;
    return {
      ...DEFAULT_BITRIX_CONFIG,
      ...parsed,
      grantedScopes: Array.isArray(parsed.grantedScopes)
        ? parsed.grantedScopes
        : [],
    };
  } catch {
    return DEFAULT_BITRIX_CONFIG;
  }
}

export function saveBitrixConfig(config: BitrixConfig): void {
  localStorage.setItem(BITRIX_CONFIG_KEY, JSON.stringify(config));
}

export function clearBitrixConfig(): BitrixConfig {
  localStorage.removeItem(BITRIX_CONFIG_KEY);
  return DEFAULT_BITRIX_CONFIG;
}

export function isBitrixConfigured(config: BitrixConfig): boolean {
  return Boolean(config.useServerEnv || config.webhookUrl.trim());
}

export function extractDomainFromWebhook(url: string): string {
  try {
    return new URL(url.trim()).hostname;
  } catch {
    return '';
  }
}

function normalizeWebhookBase(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new Error('Укажите URL входящего вебхука Битрикс24');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Некорректный формат URL вебхука');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Вебхук должен начинаться с https://');
  }
  if (!/^\/rest\/\d+\/[a-zA-Z0-9]+\/?$/.test(parsed.pathname)) {
    throw new Error(
      'Ожидается адрес вида https://company.bitrix24.ru/rest/1/код/'
    );
  }
  const normalizedPath = parsed.pathname.endsWith('/')
    ? parsed.pathname
    : `${parsed.pathname}/`;
  return `${parsed.origin}${normalizedPath}`;
}

export interface ServerBitrixStatus {
  serverConfigured: boolean;
  serverDomain: string;
}

export async function getServerBitrixStatus(): Promise<ServerBitrixStatus> {
  if (Capacitor.isNativePlatform()) {
    return { serverConfigured: false, serverDomain: '' };
  }
  try {
    const res = await fetch('/api/bitrix/status');
    if (!res.ok) return { serverConfigured: false, serverDomain: '' };
    return (await res.json()) as ServerBitrixStatus;
  } catch {
    return { serverConfigured: false, serverDomain: '' };
  }
}

interface BitrixApiResponse<T = unknown> {
  result: T;
  next?: number;
  total?: number;
  error?: string;
  error_description?: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isRateLimitError(status: number, errCode?: string, message?: string): boolean {
  const code = (errCode || '').toUpperCase();
  const msg = (message || '').toUpperCase();
  return (
    status === 429 ||
    status === 503 ||
    code.includes('QUERY_LIMIT_EXCEEDED') ||
    msg.includes('QUERY_LIMIT_EXCEEDED') ||
    msg.includes('TOO MANY REQUESTS')
  );
}

export async function callBitrixMethod<T = unknown>(
  config: BitrixConfig,
  method: string,
  params: Record<string, unknown> = {},
  attempt = 0
): Promise<BitrixApiResponse<T>> {
  if (Capacitor.isNativePlatform()) {
    const base = normalizeWebhookBase(config.webhookUrl);
    const res = await CapacitorHttp.post({
      url: `${base}${method}.json`,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      data: params,
      connectTimeout: 20000,
      readTimeout: 20000,
    });
    const data =
      typeof res.data === 'string'
        ? (JSON.parse(res.data) as BitrixApiResponse<T>)
        : (res.data as BitrixApiResponse<T>);
    if (res.status >= 400 || data?.error) {
      if (attempt < 3 && isRateLimitError(res.status, data?.error, data?.error_description)) {
        await sleep(900 * (attempt + 1));
        return callBitrixMethod<T>(config, method, params, attempt + 1);
      }
      throw new Error(
        data?.error_description ||
          data?.error ||
          `Ошибка Битрикс24 (${res.status})`
      );
    }
    return data;
  }

  const res = await fetch('/api/bitrix/call', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      method,
      params,
      webhookUrl: config.webhookUrl.trim(),
      useServerEnv: config.useServerEnv,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as BitrixApiResponse<T> & {
    error?: string;
    bitrixError?: string;
  };
  if (!res.ok || payload.error) {
    if (
      attempt < 3 &&
      isRateLimitError(res.status, payload.bitrixError || payload.error, payload.error_description)
    ) {
      await sleep(900 * (attempt + 1));
      return callBitrixMethod<T>(config, method, params, attempt + 1);
    }
    throw new Error(
      payload.error_description ||
        payload.error ||
        `Ошибка запроса к Битрикс24 (${res.status})`
    );
  }
  return payload;
}

export async function testBitrixConnection(config: BitrixConfig): Promise<{
  portalUser: string;
  portalDomain: string;
  grantedScopes: string[];
}> {
  const scopeRes = await callBitrixMethod<string[]>(config, 'scope', {});
  const grantedScopes = Array.isArray(scopeRes.result) ? scopeRes.result : [];

  let portalUser = '';
  try {
    const profileRes = await callBitrixMethod<{
      NAME?: string;
      LAST_NAME?: string;
    }>(config, 'profile', {});
    const p = profileRes.result || {};
    portalUser = [p.LAST_NAME, p.NAME].filter(Boolean).join(' ').trim();
  } catch {
    try {
      const curRes = await callBitrixMethod<{
        NAME?: string;
        LAST_NAME?: string;
      }>(config, 'user.current', {});
      const p = curRes.result || {};
      portalUser = [p.LAST_NAME, p.NAME].filter(Boolean).join(' ').trim();
    } catch {
      portalUser = 'Вебхук активен';
    }
  }

  const portalDomain = config.useServerEnv
    ? config.portalDomain || 'Серверный вебхук'
    : extractDomainFromWebhook(config.webhookUrl);

  return {
    portalUser: portalUser || 'Подключено',
    portalDomain,
    grantedScopes,
  };
}

interface BitrixDepartmentRaw {
  ID: string | number;
  NAME?: string;
}

interface BitrixUserRaw {
  ID: string | number;
  NAME?: string;
  LAST_NAME?: string;
  SECOND_NAME?: string;
  WORK_POSITION?: string;
  WORK_PHONE?: string;
  PERSONAL_MOBILE?: string;
  EMAIL?: string;
  UF_DEPARTMENT?: (number | string)[];
  ACTIVE?: boolean | string;
}

export async function fetchBitrixEmployees(
  config: BitrixConfig
): Promise<Omit<Employee, 'id'>[]> {
  const deptMap = new Map<string, string>();
  try {
    let deptStart: number | undefined = 0;
    while (deptStart !== undefined) {
      const deptRes: BitrixApiResponse<BitrixDepartmentRaw[]> =
        await callBitrixMethod<BitrixDepartmentRaw[]>(config, 'department.get', {
          start: deptStart,
        });
      const list = Array.isArray(deptRes.result) ? deptRes.result : [];
      for (const d of list) {
        if (d.ID !== undefined && d.NAME) {
          deptMap.set(String(d.ID), d.NAME);
        }
      }
      deptStart = typeof deptRes.next === 'number' ? deptRes.next : undefined;
    }
  } catch {
    // department scope may be omitted; continue without department titles
  }

  const result: Omit<Employee, 'id'>[] = [];
  let start: number | undefined = 0;

  while (start !== undefined) {
    const res: BitrixApiResponse<BitrixUserRaw[]> = await callBitrixMethod<
      BitrixUserRaw[]
    >(config, 'user.get', {
      FILTER: { ACTIVE: 'Y', USER_TYPE: 'employee' },
      SORT: 'LAST_NAME',
      ORDER: 'ASC',
      start,
    });

    const users = Array.isArray(res.result) ? res.result : [];
    for (const u of users) {
      const fullName = [u.LAST_NAME, u.NAME, u.SECOND_NAME]
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .join(' ')
        .trim();
      const displayName = fullName || u.EMAIL || `Сотрудник #${u.ID}`;
      const firstDeptId = Array.isArray(u.UF_DEPARTMENT)
        ? u.UF_DEPARTMENT[0]
        : undefined;
      const department =
        firstDeptId !== undefined ? deptMap.get(String(firstDeptId)) || '' : '';

      result.push({
        bitrixId: Number(u.ID),
        name: displayName,
        position: (u.WORK_POSITION || '').trim(),
        department,
        phone: (u.WORK_PHONE || u.PERSONAL_MOBILE || '').trim(),
        email: (u.EMAIL || '').trim(),
      });
    }

    start = typeof res.next === 'number' ? res.next : undefined;
  }

  return result;
}

const normalizeName = (val?: string) =>
  (val || '').replace(/\s+/g, ' ').trim().toLowerCase();

export function mergeBitrixEmployees(
  existing: Employee[],
  incoming: Omit<Employee, 'id'>[]
): { employees: Employee[]; added: number; updated: number } {
  const next = [...existing];
  let maxId = next.reduce((m, e) => Math.max(m, e.id || 0), 0);
  let added = 0;
  let updated = 0;

  for (const inc of incoming) {
    const idx = next.findIndex(
      (e) =>
        (inc.bitrixId && e.bitrixId === inc.bitrixId) ||
        normalizeName(e.name) === normalizeName(inc.name)
    );

    if (idx !== -1) {
      const prev = next[idx];
      next[idx] = {
        ...prev,
        name: inc.name || prev.name,
        position: inc.position || prev.position,
        department: inc.department || prev.department,
        phone: inc.phone || prev.phone,
        email: inc.email || prev.email,
        bitrixId: inc.bitrixId ?? prev.bitrixId,
      };
      updated += 1;
    } else {
      maxId += 1;
      next.push({ ...inc, id: maxId });
      added += 1;
    }
  }

  return { employees: next, added, updated };
}

interface BitrixListRaw {
  ID: string | number;
  NAME?: string;
  CODE?: string;
}

export async function fetchBitrixLists(
  config: BitrixConfig
): Promise<BitrixListSummary[]> {
  const res = await callBitrixMethod<BitrixListRaw[]>(config, 'lists.get', {
    IBLOCK_TYPE_ID: 'lists',
  });
  const rows = Array.isArray(res.result) ? res.result : [];
  return rows.map((r) => ({
    id: String(r.ID),
    name: r.NAME || `Список #${r.ID}`,
    code: r.CODE || '',
  }));
}

interface BitrixListFieldRaw {
  FIELD_ID?: string;
  CODE?: string;
  NAME?: string;
}

const WAREHOUSE_LIST_FIELDS: { code: string; name: string; type: string; sort: number }[] = [
  { code: 'INV_NUM', name: 'Инв. №', type: 'S', sort: 100 },
  { code: 'MODEL', name: 'Модель', type: 'S', sort: 200 },
  { code: 'SERIAL_NUM', name: 'Серийный №', type: 'S', sort: 300 },
  { code: 'QTY', name: 'На складе', type: 'N', sort: 400 },
  { code: 'UNIT', name: 'Ед. изм.', type: 'S', sort: 500 },
  { code: 'STATUS_TEXT', name: 'Статус', type: 'S', sort: 600 },
  { code: 'HOLDERS', name: 'У кого на руках', type: 'S', sort: 700 },
  { code: 'LOCAL_ID', name: 'ID в приложении', type: 'S', sort: 800 },
];

async function getFieldMap(
  config: BitrixConfig,
  listId: string
): Promise<Record<string, string>> {
  const res = await callBitrixMethod<Record<string, BitrixListFieldRaw>>(
    config,
    'lists.field.get',
    {
      IBLOCK_TYPE_ID: 'lists',
      IBLOCK_ID: listId,
    }
  );
  const fieldsObj = res.result || {};
  const map: Record<string, string> = {};
  for (const [key, field] of Object.entries(fieldsObj)) {
    const code = field?.CODE || key;
    const fieldId = field?.FIELD_ID || key;
    if (code && fieldId) {
      map[code] = fieldId;
    }
  }
  return map;
}

export async function ensureBitrixWarehouseList(
  config: BitrixConfig
): Promise<{ listId: string; listName: string }> {
  const existingLists = await fetchBitrixLists(config);
  const matched = existingLists.find(
    (l) =>
      l.code === 'nou_warehouse_equipment' ||
      l.name.trim().toLowerCase() === 'склад оборудования'
  );

  let listId = matched?.id || '';
  let listName = matched?.name || 'Склад оборудования';

  if (!listId) {
    const addRes = await callBitrixMethod<string | number>(config, 'lists.add', {
      IBLOCK_TYPE_ID: 'lists',
      IBLOCK_CODE: 'nou_warehouse_equipment',
      FIELDS: {
        NAME: 'Склад оборудования',
        DESCRIPTION:
          'Актуальные остатки склада и оборудование на руках у сотрудников',
        SORT: 100,
        BIZPROC: 'N',
      },
    });
    listId = String(addRes.result);
    listName = 'Склад оборудования';
  }

  const currentMap = await getFieldMap(config, listId);

  for (const fieldDef of WAREHOUSE_LIST_FIELDS) {
    if (!currentMap[fieldDef.code]) {
      await callBitrixMethod(config, 'lists.field.add', {
        IBLOCK_TYPE_ID: 'lists',
        IBLOCK_ID: listId,
        FIELDS: {
          NAME: fieldDef.name,
          TYPE: fieldDef.type,
          CODE: fieldDef.code,
          SORT: fieldDef.sort,
          IS_REQUIRED: 'N',
          MULTIPLE: 'N',
        },
      });
    }
  }

  return { listId, listName };
}

function extractListFieldValue(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'string' || typeof raw === 'number') return String(raw);
  if (Array.isArray(raw)) {
    return raw.map(extractListFieldValue).filter(Boolean).join(', ');
  }
  if (typeof raw === 'object') {
    const vals = Object.values(raw as Record<string, unknown>);
    if (vals.length === 0) return '';
    return extractListFieldValue(vals[0]);
  }
  return '';
}

function formatEquipmentStatus(item: Equipment): string {
  if (item.status === 'maintenance') return 'В ремонте';
  if (item.status === 'written_off') return 'Списано';
  if (item.quantity > 0) return 'В наличии';
  return 'Выдано';
}

function parseEquipmentStatus(text: string, qty: number): Equipment['status'] {
  const low = text.toLowerCase();
  if (low.includes('ремонт')) return 'maintenance';
  if (low.includes('спис')) return 'written_off';
  return qty > 0 ? 'available' : 'issued';
}

function isRealInventoryNumber(inv?: string): boolean {
  const normalized = (inv || '').trim().toLowerCase();
  return Boolean(
    normalized &&
      normalized !== 'б/н' &&
      normalized !== 'бн' &&
      normalized !== 'нет' &&
      normalized !== 'н/д' &&
      normalized !== '-' &&
      normalized !== '—'
  );
}

interface BitrixListElementRaw {
  ID: string | number;
  CODE?: string;
  NAME?: string;
  [prop: string]: unknown;
}

function encodeBitrixBatchCommand(
  method: string,
  params: Record<string, string | number | Record<string, string | number>>
): string {
  const parts: string[] = [];
  for (const [key, val] of Object.entries(params)) {
    if (val !== null && typeof val === 'object') {
      for (const [subKey, subVal] of Object.entries(val)) {
        parts.push(
          `${encodeURIComponent(key)}[${encodeURIComponent(subKey)}]=${encodeURIComponent(String(subVal))}`
        );
      }
    } else if (val !== undefined && val !== null) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`);
    }
  }
  return `${method}?${parts.join('&')}`;
}

interface BitrixBatchResponse {
  result?: Record<string, unknown>;
  result_error?:
    | Record<string, { error?: string; error_description?: string }>
    | unknown[];
}

export async function pushWarehouseToBitrix(
  config: BitrixConfig,
  equipment: Equipment[],
  issuedItems: IssuedItemTracking[],
  onProgress?: (done: number, total: number) => void
): Promise<{ created: number; updated: number; total: number }> {
  if (!config.listId) {
    throw new Error('Сначала выберите или создайте список «Склад оборудования»');
  }

  const fieldMap = await getFieldMap(config, config.listId);
  for (const fieldDef of WAREHOUSE_LIST_FIELDS) {
    if (!fieldMap[fieldDef.code]) {
      await callBitrixMethod(config, 'lists.field.add', {
        IBLOCK_TYPE_ID: 'lists',
        IBLOCK_ID: config.listId,
        FIELDS: {
          NAME: fieldDef.name,
          TYPE: fieldDef.type,
          CODE: fieldDef.code,
          SORT: fieldDef.sort,
          IS_REQUIRED: 'N',
          MULTIPLE: 'N',
        },
      });
    }
  }
  const refreshedMap = await getFieldMap(config, config.listId);

  const existingByCode = new Map<string, string>();
  const existingByLocalId = new Map<string, string>();
  let start: number | undefined = 0;

  while (start !== undefined) {
    const elRes: BitrixApiResponse<BitrixListElementRaw[]> =
      await callBitrixMethod<BitrixListElementRaw[]>(
        config,
        'lists.element.get',
        {
          IBLOCK_TYPE_ID: 'lists',
          IBLOCK_ID: config.listId,
          start,
        }
      );
    const elements = Array.isArray(elRes.result) ? elRes.result : [];
    for (const el of elements) {
      const elId = String(el.ID);
      if (el.CODE) existingByCode.set(el.CODE, elId);
      const localIdField = refreshedMap.LOCAL_ID;
      if (localIdField && el[localIdField] !== undefined) {
        const val = extractListFieldValue(el[localIdField]);
        if (val) existingByLocalId.set(val, elId);
      }
    }
    start = typeof elRes.next === 'number' ? elRes.next : undefined;
    if (start !== undefined) await sleep(200);
  }

  let created = 0;
  let updated = 0;

  const commands: {
    key: string;
    cmd: string;
    isUpdate: boolean;
  }[] = [];

  for (const item of equipment) {
    const holderTotals = new Map<string, number>();
    const hasRealInv = isRealInventoryNumber(item.inventoryNumber);

    for (const it of issuedItems) {
      const matchesById = it.equipmentId > 0 && it.equipmentId === item.id;
      const matchesByInv =
        !it.equipmentId &&
        hasRealInv &&
        it.inventoryNumber.trim().toLowerCase() ===
          item.inventoryNumber.trim().toLowerCase();

      if (matchesById || matchesByInv) {
        holderTotals.set(
          it.employeeName,
          (holderTotals.get(it.employeeName) || 0) + it.issuedQuantity
        );
      }
    }

    const holders = Array.from(holderTotals.entries()).map(
      ([empName, qty]) => `${empName} (${qty} ${item.unit || 'шт'})`
    );

    const holdersText = holders.length > 0 ? holders.join(', ') : 'На складе';
    const elementCode = `eq_${item.id}`;
    const displayName = item.inventoryNumber
      ? `[${item.inventoryNumber}] ${item.name}`
      : item.name;

    const fields: Record<string, string | number> = {
      NAME: displayName,
    };

    if (refreshedMap.INV_NUM) fields[refreshedMap.INV_NUM] = item.inventoryNumber || 'Б/Н';
    if (refreshedMap.MODEL) fields[refreshedMap.MODEL] = item.model || '';
    if (refreshedMap.SERIAL_NUM) fields[refreshedMap.SERIAL_NUM] = item.serialNumber || '';
    if (refreshedMap.QTY) fields[refreshedMap.QTY] = item.quantity;
    if (refreshedMap.UNIT) fields[refreshedMap.UNIT] = item.unit || 'шт';
    if (refreshedMap.STATUS_TEXT) {
      fields[refreshedMap.STATUS_TEXT] = formatEquipmentStatus(item);
    }
    if (refreshedMap.HOLDERS) fields[refreshedMap.HOLDERS] = holdersText;
    if (refreshedMap.LOCAL_ID) fields[refreshedMap.LOCAL_ID] = String(item.id);

    const existingId =
      existingByCode.get(elementCode) || existingByLocalId.get(String(item.id));

    if (existingId) {
      commands.push({
        key: `u_${item.id}`,
        isUpdate: true,
        cmd: encodeBitrixBatchCommand('lists.element.update', {
          IBLOCK_TYPE_ID: 'lists',
          IBLOCK_ID: config.listId,
          ELEMENT_ID: existingId,
          FIELDS: fields,
        }),
      });
    } else {
      commands.push({
        key: `a_${item.id}`,
        isUpdate: false,
        cmd: encodeBitrixBatchCommand('lists.element.add', {
          IBLOCK_TYPE_ID: 'lists',
          IBLOCK_ID: config.listId,
          ELEMENT_CODE: elementCode,
          FIELDS: fields,
        }),
      });
    }
  }

  const BATCH_SIZE = 45;
  for (let i = 0; i < commands.length; i += BATCH_SIZE) {
    const chunk = commands.slice(i, i + BATCH_SIZE);
    const cmdMap: Record<string, string> = {};
    for (const c of chunk) {
      cmdMap[c.key] = c.cmd;
    }

    const batchRes = await callBitrixMethod<BitrixBatchResponse>(config, 'batch', {
      halt: 0,
      cmd: cmdMap,
    });

    const errMap = batchRes.result?.result_error;
    if (errMap && !Array.isArray(errMap)) {
      const entries = Object.values(errMap);
      if (entries.length > 0) {
        const first = entries[0];
        throw new Error(
          first?.error_description ||
            first?.error ||
            'Ошибка пакетной выгрузки в Битрикс24'
        );
      }
    }

    for (const c of chunk) {
      if (c.isUpdate) updated += 1;
      else created += 1;
    }

    onProgress?.(Math.min(i + chunk.length, commands.length), commands.length);
    if (i + BATCH_SIZE < commands.length) {
      await sleep(550);
    }
  }

  return { created, updated, total: equipment.length };
}

export async function pullEquipmentFromBitrix(
  config: BitrixConfig,
  existingEquipment: Equipment[]
): Promise<{ equipment: Equipment[]; added: number; updated: number }> {
  if (!config.listId) {
    throw new Error('Сначала выберите список «Склад оборудования»');
  }

  const fieldMap = await getFieldMap(config, config.listId);
  const pulled: BitrixListElementRaw[] = [];
  let start: number | undefined = 0;

  while (start !== undefined) {
    const res: BitrixApiResponse<BitrixListElementRaw[]> =
      await callBitrixMethod<BitrixListElementRaw[]>(
        config,
        'lists.element.get',
        {
          IBLOCK_TYPE_ID: 'lists',
          IBLOCK_ID: config.listId,
          start,
        }
      );
    const items = Array.isArray(res.result) ? res.result : [];
    pulled.push(...items);
    start = typeof res.next === 'number' ? res.next : undefined;
  }

  const next = [...existingEquipment];
  let maxId = next.reduce((m, e) => Math.max(m, e.id || 0), 0);
  let added = 0;
  let updated = 0;

  for (const el of pulled) {
    const rawName = (el.NAME || '').trim();
    const invFromProp = fieldMap.INV_NUM
      ? extractListFieldValue(el[fieldMap.INV_NUM]).trim()
      : '';
    const invMatch = rawName.match(/^\[([^\]]+)\]\s*(.+)$/);
    const inventoryNumber = invFromProp || invMatch?.[1] || `BX-${el.ID}`;
    const cleanName = invMatch?.[2]?.trim() || rawName || 'Оборудование';

    const localIdRaw = fieldMap.LOCAL_ID
      ? extractListFieldValue(el[fieldMap.LOCAL_ID])
      : el.CODE?.startsWith('eq_')
        ? el.CODE.slice(3)
        : '';
    const parsedLocalId = Number(localIdRaw);

    const qtyRaw = fieldMap.QTY ? extractListFieldValue(el[fieldMap.QTY]) : '';
    const qty = Math.max(0, Number.parseInt(qtyRaw || '0', 10) || 0);
    const statusText = fieldMap.STATUS_TEXT
      ? extractListFieldValue(el[fieldMap.STATUS_TEXT])
      : '';
    const model = fieldMap.MODEL
      ? extractListFieldValue(el[fieldMap.MODEL]).trim()
      : '';
    const serialNumber = fieldMap.SERIAL_NUM
      ? extractListFieldValue(el[fieldMap.SERIAL_NUM]).trim()
      : '';
    const unit =
      (fieldMap.UNIT
        ? extractListFieldValue(el[fieldMap.UNIT]).trim()
        : '') || 'шт';

    const idx = next.findIndex(
      (item) =>
        (parsedLocalId > 0 && item.id === parsedLocalId) ||
        (isRealInventoryNumber(inventoryNumber) &&
          item.inventoryNumber === inventoryNumber)
    );

    if (idx !== -1) {
      next[idx] = {
        ...next[idx],
        inventoryNumber,
        name: cleanName,
        model: model || next[idx].model,
        serialNumber: serialNumber || next[idx].serialNumber,
        quantity: qty,
        unit,
        status: parseEquipmentStatus(statusText, qty),
      };
      updated += 1;
    } else {
      maxId += 1;
      next.push({
        id: maxId,
        inventoryNumber,
        name: cleanName,
        model,
        serialNumber,
        quantity: qty,
        unit,
        status: parseEquipmentStatus(statusText, qty),
        isConsumable: false,
      });
      added += 1;
    }
  }

  return { equipment: next, added, updated };
}

export async function notifyBitrixOnIssue(
  config: BitrixConfig,
  employee: Employee | undefined,
  items: BatchIssuePayloadItem[],
  equipment: Equipment[]
): Promise<{ notified: boolean; postedToFeed: boolean; warning?: string }> {
  if (!isBitrixConfigured(config)) {
    return { notified: false, postedToFeed: false };
  }

  const lines = items.map((it) => {
    const eq = equipment.find((e) => e.id === it.equipmentId);
    const inv = eq?.inventoryNumber ? `[${eq.inventoryNumber}] ` : '';
    const name = eq?.name || 'Оборудование';
    const unit = eq?.unit || 'шт';
    return `• ${inv}${name} — ${it.quantity} ${unit}`;
  });

  const targetName = employee?.name || items[0]?.employeeName || 'Сотрудник';
  const msg = `Вам выдано оборудование со склада:\n${lines.join('\n')}`;

  let notified = false;
  let postedToFeed = false;
  const warnings: string[] = [];

  if (config.notifyEmployeeOnIssue && employee?.bitrixId) {
    try {
      await callBitrixMethod(config, 'im.notify.system.add', {
        USER_ID: employee.bitrixId,
        MESSAGE: msg,
      });
      notified = true;
    } catch (err: unknown) {
      warnings.push(
        err instanceof Error ? err.message : 'Нет прав на уведомления (im)'
      );
    }
  }

  if (config.postToFeed) {
    try {
      await callBitrixMethod(config, 'log.blogpost.add', {
        POST_TITLE: `Выдача оборудования: ${targetName}`,
        POST_MESSAGE: `Сотруднику ${targetName} выдано со склада:\n${lines.join('\n')}`,
      });
      postedToFeed = true;
    } catch (err: unknown) {
      warnings.push(
        err instanceof Error ? err.message : 'Нет прав на публикацию в ленту (log)'
      );
    }
  }

  return {
    notified,
    postedToFeed,
    warning: warnings.length > 0 ? warnings.join('; ') : undefined,
  };
}