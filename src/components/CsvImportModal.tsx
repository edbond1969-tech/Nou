import React, { useRef, useState } from 'react';
import {
  Check,
  CircleAlert,
  Database,
  FileText,
  Upload,
} from 'lucide-react';
import { Equipment } from '../types';
import {
  detectColumnMapping,
  detectDelimiter,
  parseCsv,
  SAMPLE_EQUIPMENT_CSV,
} from '../utils/csvUtils';
import { Modal } from './ui/Modal';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportEquipment: (items: Equipment[], overwrite: boolean) => void;
}

export function CsvImportModal({
  isOpen,
  onClose,
  onImportEquipment,
}: CsvImportModalProps) {
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [delimiterMode, setDelimiterMode] = useState('auto');
  const [overwrite, setOverwrite] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const detectedDelimiter =
    delimiterMode === 'auto' ? detectDelimiter(csvText) : delimiterMode;
  const rows = parseCsv(csvText, detectedDelimiter);
  const hasRows = rows.length > 0;
  const headers = hasRows ? rows[0] : [];
  const dataRows = hasRows ? rows.slice(1) : [];
  const mapping = detectColumnMapping(headers);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCsvText(String(ev.target?.result || ''));
    };
    reader.onerror = () => {
      setError('Не удалось прочитать файл');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setFileName(file.name);
      setError('');
      const reader = new FileReader();
      reader.onload = (ev) => {
        setCsvText(String(ev.target?.result || ''));
      };
      reader.readAsText(file, 'utf-8');
    }
  };

  const handleLoadSample = () => {
    setCsvText(SAMPLE_EQUIPMENT_CSV);
    setFileName('sample_equipment_4_columns.csv');
    setError('');
  };

  const handleImport = () => {
    if (dataRows.length === 0) {
      setError('Нет данных для импорта. Проверьте содержимое CSV.');
      return;
    }

    const { inventoryCol, nameCol, modelCol, serialCol, quantityCol, unitCol } =
      mapping;

    const imported: Equipment[] = dataRows
      .filter((row) => row.some((cell) => cell.trim().length > 0))
      .map((row, idx) => {
        const inv =
          (row[inventoryCol] || '').trim() ||
          `БП-${String(idx + 1).padStart(6, '0')}`;
        const eqName = (row[nameCol] || '').trim() || 'Оборудование';
        const eqModel =
          modelCol >= 0 && row[modelCol] ? row[modelCol].trim() : '';
        const eqSerial =
          serialCol >= 0 && row[serialCol] ? row[serialCol].trim() : '';
        const eqQty =
          quantityCol >= 0 && !isNaN(Number(row[quantityCol]))
            ? Math.max(0, Number(row[quantityCol]))
            : 1;
        const eqUnit =
          unitCol >= 0 && row[unitCol] ? row[unitCol].trim() : 'шт';

        return {
          id: Date.now() + idx,
          inventoryNumber: inv,
          name: eqName,
          model: eqModel,
          serialNumber: eqSerial,
          status: eqQty > 0 ? 'available' : 'issued',
          quantity: eqQty,
          unit: eqUnit,
          isConsumable: false,
        };
      });

    onImportEquipment(imported, overwrite);
    onClose();
  };

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
      >
        Отмена
      </button>
      <button
        id="btn-confirm-import-csv"
        type="button"
        disabled={dataRows.length === 0}
        onClick={handleImport}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Check className="w-4 h-4" />
        Импортировать{' '}
        {dataRows.length > 0 ? `(${dataRows.length} записей)` : ''}
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Импорт оборудования из CSV"
      subtitle="Поддержка разделителей «;» и «,», кавычек и русских колонок Excel"
      icon={<Database className="w-5 h-5" />}
      size="lg"
      footer={footer}
    >
      <div className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl">
            <CircleAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/70 hover:bg-blue-50/30 rounded-2xl p-6 text-center cursor-pointer transition-colors"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv,.txt"
            className="hidden"
          />
          <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-800">
            {fileName ? (
              <span className="text-blue-700 font-bold">
                Выбран файл: {fileName}
              </span>
            ) : (
              'Нажмите для выбора CSV файла или перетащите его сюда'
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Поддерживаются форматы с 2, 3 или 4 столбцами: Инвентарный номер,
            Наименование, Модель, Серийный номер
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-600 font-medium">Разделитель:</span>
              <select
                value={delimiterMode}
                onChange={(e) => setDelimiterMode(e.target.value)}
                className="px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs"
              >
                <option value="auto">Авто (определять автоматически)</option>
                <option value=";">Точка с запятой «;» (Excel РФ)</option>
                <option value=",">Запятая «,»</option>
                <option value={'\t'}>Табуляция</option>
              </select>
            </div>
            <span className="text-slate-400">|</span>
            <span className="text-slate-500">
              Определён:{' '}
              <strong className="text-blue-700">
                {detectedDelimiter === ';'
                  ? 'Точка с запятой (;)'
                  : detectedDelimiter === ','
                    ? 'Запятая (,)'
                    : 'Табуляция'}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Загрузить пример из ТЗ (Faro, Sokkia, DeWalt)
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Содержимое CSV (можно вставить или отредактировать):
            </label>
            <span className="text-[11px] text-slate-400">
              {rows.length > 0 ? `Всего строк: ${rows.length}` : 'Пусто'}
            </span>
          </div>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={`Инвентарный номер;Наименование;Модель;Серийный номер\nБП-000091;Сканер;Сканер лазерный Faro Focus Premium (70);LLS 092230262\nБП-000001;Тахеометр;Тахеометр электронный Sokkia CX101;CX101-5541`}
            className="w-full font-mono text-xs p-3 bg-slate-900 text-emerald-400 rounded-xl border border-slate-800 focus:ring-2 focus:ring-blue-500 outline-hidden"
          />
        </div>

        {rows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 uppercase tracking-wider">
                Предпросмотр структуры данных:
              </span>
              <span className="text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Строк к импорту: {dataRows.length}
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 sticky top-0 text-slate-700 border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="p-2 border-r border-slate-200 text-center w-10">
                      #
                    </th>
                    {headers.map((h, idx) => (
                      <th key={idx} className="p-2 border-r border-slate-200">
                        <div className="truncate">
                          {h || `Колонка ${idx + 1}`}
                        </div>
                        <div className="text-[10px] text-blue-700 font-normal">
                          {idx === mapping.inventoryCol
                            ? '→ Инв. номер'
                            : idx === mapping.nameCol
                              ? '→ Наименование'
                              : idx === mapping.modelCol
                                ? '→ Модель'
                                : idx === mapping.serialCol
                                  ? '→ Серийный номер'
                                  : ''}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {dataRows.slice(0, 8).map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-slate-50">
                      <td className="p-2 text-center text-slate-400 border-r border-slate-100 font-mono text-[11px]">
                        {rowIdx + 1}
                      </td>
                      {headers.map((_, colIdx) => (
                        <td
                          key={colIdx}
                          className={`p-2 border-r border-slate-100 truncate max-w-[200px] ${
                            colIdx === mapping.inventoryCol
                              ? 'font-bold text-blue-900'
                              : ''
                          }`}
                        >
                          {row[colIdx] || (
                            <span className="text-slate-300 italic">пусто</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {dataRows.length > 8 && (
              <p className="text-[11px] text-slate-400 text-right">
                Показаны первые 8 из {dataRows.length} записей
              </p>
            )}
          </div>
        )}

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-800">
              Режим импорта
            </div>
            <div className="text-[11px] text-slate-500">
              {overwrite
                ? 'Все текущее оборудование будет удалено и заменено новыми записями из файла'
                : 'Новые позиции будут добавлены в существующий каталог'}
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={overwrite}
              onChange={(e) => setOverwrite(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            />
            <span className={overwrite ? 'text-red-700 font-bold' : ''}>
              Перезаписать базу
            </span>
          </label>
        </div>
      </div>
    </Modal>
  );
}
