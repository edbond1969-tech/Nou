import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { BackupData } from '../types';

export function formatBackupFileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const d = `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
  const t = `${pad(date.getHours())}-${pad(date.getMinutes())}`;
  return `Резервная_копия_оборудования_${d}_${t}.json`;
}

export function createBackupPayload(data: {
  equipment: BackupData['equipment'];
  employees: BackupData['employees'];
  history: BackupData['history'];
}): { fileName: string; jsonContent: string } {
  const now = new Date();
  const fileName = formatBackupFileName(now);
  const payload: BackupData = {
    timestamp: now.toISOString(),
    created: now.toLocaleString('ru-RU'),
    app: 'Управление оборудованием',
    version: 3,
    equipment: data.equipment,
    employees: data.employees,
    history: data.history,
  };
  return {
    fileName,
    jsonContent: JSON.stringify(payload, null, 2),
  };
}

export interface BackupResult {
  success: boolean;
  message: string;
  fileName: string;
  path?: string;
  shared?: boolean;
}

export async function shareBackup(data: {
  equipment: BackupData['equipment'];
  employees: BackupData['employees'];
  history: BackupData['history'];
}): Promise<BackupResult> {
  const { fileName, jsonContent } = createBackupPayload(data);

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await Filesystem.writeFile({
        path: fileName,
        data: jsonContent,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({
        title: 'Резервная копия оборудования',
        text: `Резервная копия базы данных от ${new Date().toLocaleDateString('ru-RU')}`,
        url: res.uri,
        dialogTitle: 'Сохранить или отправить резервную копию',
      });
      return {
        success: true,
        message: 'Файл отправлен через системное меню «Поделиться»',
        fileName,
        path: res.uri,
        shared: true,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('cancel')) {
        return { success: false, message: 'Отправка отменена', fileName };
      }
      console.warn('Native Share failed, trying fallbacks:', err);
    }
  }

  if (typeof navigator !== 'undefined' && navigator.canShare) {
    try {
      const blob = new Blob([jsonContent], {
        type: 'application/json;charset=utf-8',
      });
      const file = new File([blob], fileName, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Резервная копия оборудования',
          text: `Резервная копия базы данных от ${new Date().toLocaleDateString('ru-RU')}`,
        });
        return {
          success: true,
          message: 'Файл отправлен через системное меню «Поделиться»',
          fileName,
          shared: true,
        };
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { success: false, message: 'Отправка отменена', fileName };
      }
      console.warn('Web Share failed:', err);
    }
  }

  return saveBackupToDevice(data);
}

export async function saveBackupToDevice(data: {
  equipment: BackupData['equipment'];
  employees: BackupData['employees'];
  history: BackupData['history'];
}): Promise<BackupResult> {
  const { fileName, jsonContent } = createBackupPayload(data);

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await Filesystem.writeFile({
        path: fileName,
        data: jsonContent,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      return {
        success: true,
        message: `Сохранено: «Документы/${fileName}»`,
        fileName,
        path: res.uri,
      };
    } catch (err) {
      console.warn('Documents save failed:', err);
    }

    try {
      const res = await Filesystem.writeFile({
        path: fileName,
        data: jsonContent,
        directory: Directory.External,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      return {
        success: true,
        message: `Сохранено: ${res.uri}`,
        fileName,
        path: res.uri,
      };
    } catch (err) {
      console.error('External save failed:', err);
    }

    try {
      const res = await Filesystem.writeFile({
        path: fileName,
        data: jsonContent,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
        recursive: true,
      });
      return {
        success: true,
        message: `Сохранено во временную папку: ${res.uri}`,
        fileName,
        path: res.uri,
      };
    } catch (err) {
      console.error('Cache save failed:', err);
      return {
        success: false,
        message: 'Не удалось сохранить файл. Проверьте разрешения приложения.',
        fileName,
      };
    }
  }

  try {
    const blob = new Blob([jsonContent], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return {
      success: true,
      message: `Файл «${fileName}» скачан`,
      fileName,
    };
  } catch (err) {
    console.error('Web download error:', err);
    return {
      success: false,
      message: 'Не удалось скачать файл',
      fileName,
    };
  }
}
