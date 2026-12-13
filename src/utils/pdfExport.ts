import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { Equipment, Employee, IssuedItemTracking } from '../types';

let cachedFontBase64: string | null = null;

async function loadFont(): Promise<string> {
  if (cachedFontBase64) return cachedFontBase64;

  const res = await fetch('fonts/Roboto-Regular.ttf');
  if (!res.ok) {
    throw new Error(
      'Не удалось загрузить шрифт. Убедитесь, что файл Roboto-Regular.ttf лежит в public/fonts/.'
    );
  }
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(
      null,
      Array.from(bytes.subarray(i, i + chunk))
    );
  }
  cachedFontBase64 = btoa(binary);
  return cachedFontBase64;
}

export async function exportEmployeeEquipmentPdf(
  employee: Employee,
  issuedItems: IssuedItemTracking[],
  equipment: Equipment[]
): Promise<void> {
  const myItems = issuedItems.filter(
    (it) => it.employeeName === employee.name && it.issuedQuantity > 0
  );

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const fontBase64 = await loadFont();
  doc.addFileToVFS('Roboto-Regular.ttf', fontBase64);
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
  doc.setFont('Roboto');

  const now = new Date();
  const dateStr = now.toLocaleDateString('ru-RU');
  const timeStr = now.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Заголовок
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('Список выданного оборудования', 105, 15, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`от ${dateStr} ${timeStr}`, 105, 21, { align: 'center' });

  // Карточка сотрудника
  doc.setFillColor(241, 245, 249);
  doc.rect(14, 28, 182, 22, 'F');

  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text('СОТРУДНИК', 18, 33);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(employee.name, 18, 39);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const details = [
    employee.position || 'Должность не указана',
    employee.department ? ` • ${employee.department}` : '',
    employee.phone ? ` • Тел.: ${employee.phone}` : '',
  ].join('');
  doc.text(details, 18, 45);

  const totalUnits = myItems.reduce((s, it) => s + it.issuedQuantity, 0);

  autoTable(doc, {
    startY: 55,
    head: [['№', 'Инв. №', 'Наименование', 'Модель', 'S/N', 'Кол-во']],
    body: myItems.map((item, idx) => {
      const eq = equipment.find(
        (e) =>
          e.id === item.equipmentId ||
          e.inventoryNumber === item.inventoryNumber
      );
      return [
        String(idx + 1),
        item.inventoryNumber,
        eq?.name || item.equipmentName,
        eq?.model || item.model || '—',
        eq?.serialNumber || item.serialNumber || '—',
        `${item.issuedQuantity} ${eq?.unit || 'шт'}`,
      ];
    }),
    theme: 'grid',
    styles: {
      font: 'Roboto',
      fontSize: 9,
      cellPadding: 2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      font: 'Roboto',
      fillColor: [30, 64, 175],
      textColor: 255,
      fontStyle: 'normal',
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 25, textColor: [30, 58, 138] },
      2: { cellWidth: 50 },
      3: { cellWidth: 45 },
      4: { cellWidth: 30 },
      5: { cellWidth: 18, halign: 'center' },
    },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY || 60;

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Итого: ${totalUnits} ед.`, 196, finalY + 10, { align: 'right' });

  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('Выдал: _______________________', 14, finalY + 45);
  doc.text('Получил: _____________________', 110, finalY + 45);

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('(должность, подпись)', 14, finalY + 50);
  doc.text('(подпись сотрудника)', 110, finalY + 50);

  const safeName = employee.name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '_');
  const fileName = `Список_оборудования_${safeName}.pdf`;

  if (!Capacitor.isNativePlatform()) {
    doc.save(fileName);
    return;
  }

  const pdfBase64 = doc.output('datauristring').split(',')[1];
  const result = await Filesystem.writeFile({
    path: fileName,
    data: pdfBase64,
    directory: Directory.Cache,
    recursive: true,
  });

  try {
    await Share.share({
      title: 'Список оборудования',
      text: `${employee.name} — список выданного оборудования`,
      url: result.uri,
      dialogTitle: 'Сохранить или отправить PDF',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.toLowerCase().includes('cancel')) return;
    throw err;
  }
}

export async function exportIssueReceiptPdf(
  employee: Employee,
  issuedBatch: { equipmentId: number; quantity: number }[],
  equipment: Equipment[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const fontBase64 = await loadFont();
  doc.addFileToVFS('Roboto-Regular.ttf', fontBase64);
  doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
  doc.setFont('Roboto');

  const now = new Date();
  const dateStr = now.toLocaleDateString('ru-RU');
  const timeStr = now.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('Накладная выдачи оборудования', 105, 15, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`от ${dateStr} ${timeStr}`, 105, 21, { align: 'center' });

  doc.setFillColor(241, 245, 249);
  doc.rect(14, 28, 182, 22, 'F');

  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text('ПОЛУЧАТЕЛЬ', 18, 33);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(employee.name, 18, 39);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const details = [
    employee.position || 'Должность не указана',
    employee.department ? ` • ${employee.department}` : '',
    employee.phone ? ` • Тел.: ${employee.phone}` : '',
  ].join('');
  doc.text(details, 18, 45);

  const totalUnits = issuedBatch.reduce((s, it) => s + it.quantity, 0);

  autoTable(doc, {
    startY: 55,
    head: [['№', 'Инв. №', 'Наименование', 'Модель', 'S/N', 'Кол-во']],
    body: issuedBatch.map((item, idx) => {
      const eq = equipment.find((e) => e.id === item.equipmentId);
      return [
        String(idx + 1),
        eq?.inventoryNumber || 'Б/Н',
        eq?.name || 'Оборудование',
        eq?.model || '—',
        eq?.serialNumber || '—',
        `${item.quantity} ${eq?.unit || 'шт'}`,
      ];
    }),
    theme: 'grid',
    styles: {
      font: 'Roboto',
      fontSize: 9,
      cellPadding: 2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      font: 'Roboto',
      fillColor: [30, 64, 175],
      textColor: 255,
      fontStyle: 'normal',
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 25, textColor: [30, 58, 138] },
      2: { cellWidth: 50 },
      3: { cellWidth: 45 },
      4: { cellWidth: 30 },
      5: { cellWidth: 18, halign: 'center' },
    },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY || 60;

  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Итого выдано: ${totalUnits} ед.`, 196, finalY + 10, {
    align: 'right',
  });

  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('Выдал: _______________________', 14, finalY + 40);
  doc.text('Получил: _____________________', 110, finalY + 40);

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('(должность, подпись)', 14, finalY + 45);
  doc.text('(подпись сотрудника)', 110, finalY + 45);

  const safeName = employee.name.replace(/[^a-zA-Zа-яА-Я0-9]/g, '_');
  const fileName = `Выдача_${safeName}_${dateStr}.pdf`;

  if (!Capacitor.isNativePlatform()) {
    doc.save(fileName);
    return;
  }

  const pdfBase64 = doc.output('datauristring').split(',')[1];
  const result = await Filesystem.writeFile({
    path: fileName,
    data: pdfBase64,
    directory: Directory.Cache,
    recursive: true,
  });

  try {
    await Share.share({
      title: 'Накладная выдачи оборудования',
      text: `${employee.name} — список выданного оборудования`,
      url: result.uri,
      dialogTitle: 'Распечатать или отправить PDF',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.toLowerCase().includes('cancel')) return;
    throw err;
  }
}