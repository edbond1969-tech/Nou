import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Employee, Equipment, HistoryRecord } from '../types';

export function detectDelimiter(text: string): string {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return ';';
  const first = lines[0];
  const semiCount = (first.match(/;/g) || []).length;
  const commaCount = (first.match(/,/g) || []).length;
  const tabCount = (first.match(/\t/g) || []).length;
  if (semiCount >= commaCount && semiCount >= tabCount) return ';';
  if (commaCount >= tabCount) return ',';
  return '\t';
}

export function parseCsvLine(line: string, delimiter = ';'): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i += 2;
        continue;
      }
      inQuotes = !inQuotes;
      i++;
      continue;
    }
    if (!inQuotes && line.startsWith(delimiter, i)) {
      fields.push(current.trim());
      current = '';
      i += delimiter.length;
      continue;
    }
    current += ch;
    i++;
  }

  fields.push(current.trim());
  return fields;
}

export function parseCsv(text: string, customDelimiter?: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const delimiter = customDelimiter || detectDelimiter(cleaned);
  const rawLines = cleaned.split(/\r?\n/);
  const rows: string[][] = [];

  let acc = '';
  let inQuotes = false;

  for (const rawLine of rawLines) {
    if (!acc && !rawLine.trim()) continue;

    for (let i = 0; i < rawLine.length; i++) {
      if (rawLine[i] === '"') {
        if (i + 1 < rawLine.length && rawLine[i + 1] === '"') {
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      }
    }

    acc = acc ? acc + '\n' + rawLine : rawLine;

    if (!inQuotes) {
      const parsed = parseCsvLine(acc, delimiter);
      if (
        parsed.length > 1 &&
        parsed[parsed.length - 1] === '' &&
        rawLine.trim().endsWith(delimiter)
      ) {
        parsed.pop();
      }
      if (parsed.some((cell) => cell.length > 0)) {
        rows.push(parsed);
      }
      acc = '';
    }
  }

  return rows;
}

export interface ColumnMapping {
  inventoryCol: number;
  nameCol: number;
  modelCol: number;
  serialCol: number;
  quantityCol: number;
  unitCol: number;
  isConsumableCol: number;
}

export function detectColumnMapping(headers: string[]): ColumnMapping {
  const lower = headers.map((h) => h.toLowerCase().trim());

  let inventoryCol = lower.findIndex(
    (h) =>
      h.includes('инв') ||
      h.includes('код') ||
      h.includes('номер') ||
      h.includes('inv')
  );
  let nameCol = lower.findIndex(
    (h) =>
      h.includes('наименов') ||
      h.includes('назван') ||
      h.includes('имя') ||
      h.includes('оборудов') ||
      h.includes('name')
  );
  let modelCol = lower.findIndex(
    (h) =>
      h.includes('модел') ||
      h.includes('тип') ||
      h.includes('марк') ||
      h.includes('model')
  );
  let serialCol = lower.findIndex(
    (h) =>
      h.includes('серийн') ||
      h.includes('сер.ном') ||
      h.includes('s/n') ||
      h.includes('serial')
  );
  const quantityCol = lower.findIndex(
    (h) =>
      h.includes('колич') ||
      h.includes('остат') ||
      h.includes('кол-во') ||
      h.includes('qty')
  );
  const unitCol = lower.findIndex(
    (h) => h.includes('един') || h.includes('ед.изм') || h.includes('unit')
  );
  const isConsumableCol = lower.findIndex(
    (h) =>
      h.includes('расход') ||
      h.includes('материал') ||
      h.includes('consumable')
  );

  if (inventoryCol === -1 && headers.length > 0) inventoryCol = 0;
  if (nameCol === -1 && headers.length > 1) nameCol = 1;
  if (modelCol === -1 && headers.length > 2) modelCol = 2;
  if (serialCol === -1 && headers.length > 3) serialCol = 3;

  return {
    inventoryCol,
    nameCol,
    modelCol,
    serialCol,
    quantityCol,
    unitCol,
    isConsumableCol,
  };
}

export function escapeCsvField(val: string): string {
  if (!val) return '';
  if (
    val.includes(';') ||
    val.includes(',') ||
    val.includes('"') ||
    val.includes('\n')
  ) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function exportEquipmentToCsv(equipment: Equipment[]): string {
  const headers = [
    'Инвентарный номер',
    'Наименование',
    'Модель',
    'Серийный номер',
    'Статус',
    'Количество',
    'Ед.изм',
    'Расходник',
  ];

  const rows = equipment.map((item) => [
    escapeCsvField(item.inventoryNumber),
    escapeCsvField(item.name),
    escapeCsvField(item.model),
    escapeCsvField(item.serialNumber),
    escapeCsvField(
      item.status === 'available'
        ? 'В наличии'
        : item.status === 'issued'
          ? 'Выдано'
          : item.status === 'maintenance'
            ? 'В ремонте'
            : 'Списано'
    ),
    item.quantity.toString(),
    escapeCsvField(item.unit),
    item.isConsumable ? 'Да' : 'Нет',
  ]);

  return '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
}

export function exportEmployeesToCsv(employees: Employee[]): string {
  const headers = ['ID', 'ФИО', 'Должность', 'Отдел', 'Телефон', 'Email'];
  const rows = employees.map((emp) => [
    emp.id.toString(),
    escapeCsvField(emp.name),
    escapeCsvField(emp.position),
    escapeCsvField(emp.department),
    escapeCsvField(emp.phone),
    escapeCsvField(emp.email),
  ]);
  return '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
}

export function exportHistoryToCsv(history: HistoryRecord[]): string {
  const headers = [
    'ID',
    'Дата',
    'Инвентарный номер',
    'Оборудование',
    'Сотрудник',
    'Действие',
    'Количество',
    'Примечание',
  ];
  const rows = history.map((h) => [
    h.id.toString(),
    h.date,
    escapeCsvField(h.inventoryNumber),
    escapeCsvField(h.equipmentName),
    escapeCsvField(h.employeeName),
    escapeCsvField(h.action),
    h.quantity.toString(),
    escapeCsvField(h.note || ''),
  ]);
  return '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
}

export async function downloadOrShareCsv(
  csvContent: string,
  fileName: string
): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  let fileUri = '';
  try {
    const res = await Filesystem.writeFile({
      path: fileName,
      data: csvContent,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    fileUri = res.uri;
  } catch (cacheErr) {
    console.error('Cache write failed:', cacheErr);
    try {
      const res = await Filesystem.writeFile({
        path: fileName,
        data: csvContent,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      fileUri = res.uri;
    } catch (docErr) {
      console.error('Documents write failed:', docErr);
      throw new Error(
        'Не удалось сохранить CSV-файл. Проверьте разрешения приложения.'
      );
    }
  }

  try {
    await Share.share({
      title: 'Экспорт CSV',
      text: fileName,
      url: fileUri,
      dialogTitle: 'Сохранить или отправить CSV-файл',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('cancel')) return;
    console.warn('Share failed:', err);
  }
}

export const SAMPLE_EQUIPMENT_CSV = `Инвентарный номер;Наименование;Модель;Серийный номер
БП-000091;Сканер;Сканер лазерный Faro Focus Premium (70);LLS 092230262
БП-000038;Сканер;Сканер лазерный Faro Focus 3D S150;SN-3D-8821
00-00000194;Спектр;Спектр-4.32 прибор для диагностики свай;SP-432-09
БП-00000778;Спектрометр;Спектрометр лазерный портативный ЛИС-01;LIS-01-2022
БП-000001;Тахеометр;Тахеометр электронный Sokkia CX101;CX101-5541
БП-000041;Тахеометр;Тахеометр электронный iM-105, поверенный;IM105-9921
БП-00003241;Аккумулятор;Батарея аккумуляторная Faro серия M/S;FARO-MS-441
БП-00003071;Аккумулятор;"(18В, 5.0 А*ч; Li-ion) DeWalt DCB 184";DW-184-01
БП-00003880;Аккумулятор;DeWalt DCB547 (18V, 9.0 А/ч Li-ion);DW-547-09
БП-00003866;Аккумулятор;Hilti B 36/5.2 Li-ion (б/н);HILTI-B36`;
