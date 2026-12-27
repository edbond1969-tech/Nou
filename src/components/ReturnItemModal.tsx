import React, { useEffect, useState } from 'react';
import { Minus, RotateCcw } from 'lucide-react';
import { IssuedItemTracking, ReturnCondition } from '../types';
import { Modal } from './ui/Modal';

interface ReturnItemModalProps {
  item: IssuedItemTracking | null;
  unit?: string;
  initialQuantity?: number;
  onClose: () => void;
  onConfirm: (payload: {
    equipmentId: number;
    employeeName: string;
    quantity: number;
    note: string;
    condition: ReturnCondition;
  }) => void;
}

const CONDITION_OPTIONS: { value: ReturnCondition; label: string }[] = [
  { value: 'ok', label: 'Исправно' },
  { value: 'maintenance', label: 'В ремонт' },
  { value: 'written_off', label: 'Списание' },
];

export function ReturnItemModal({
  item,
  unit = 'шт',
  initialQuantity,
  onClose,
  onConfirm,
}: ReturnItemModalProps) {
  const maxQty = item?.issuedQuantity || 1;
  const [quantity, setQuantity] = useState(maxQty);
  const [qtyInput, setQtyInput] = useState(String(maxQty));
  const [condition, setCondition] = useState<ReturnCondition>('ok');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!item) return;
    const startQty = Math.min(
      item.issuedQuantity,
      Math.max(1, initialQuantity ?? item.issuedQuantity)
    );
    setQuantity(startQty);
    setQtyInput(String(startQty));
    setCondition('ok');
    setNote('');
  }, [item, initialQuantity]);

  if (!item) return null;

  const setClamped = (val: number) => {
    const next = Math.min(maxQty, Math.max(1, Math.floor(val)));
    setQuantity(next);
    setQtyInput(String(next));
  };

  const handleInputChange = (raw: string) => {
    setQtyInput(raw);
    if (raw.trim() === '') return;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      setQuantity(Math.min(maxQty, Math.max(1, parsed)));
    }
  };

  const handleInputBlur = () => {
    const parsed = Number.parseInt(qtyInput, 10);
    if (Number.isNaN(parsed)) {
      setQtyInput(String(quantity));
    } else {
      setClamped(parsed);
    }
  };

  const remaining = Math.max(0, maxQty - quantity);
  const isPartial = remaining > 0;
  const unitLabel = unit || 'шт';

  const quickPresets = Array.from(
    new Set(
      [
        1,
        maxQty >= 4 ? Math.floor(maxQty / 2) : null,
        maxQty,
      ].filter((v): v is number => v !== null && v >= 1 && v <= maxQty)
    )
  ).sort((a, b) => a - b);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const finalQty = Math.min(maxQty, Math.max(1, quantity));
    const defaultNote =
      isPartial && condition !== 'written_off'
        ? `Частичный возврат (${finalQty} из ${maxQty} ${unitLabel})`
        : '';
    onConfirm({
      equipmentId: item.equipmentId,
      employeeName: item.employeeName,
      quantity: finalQty,
      note: note.trim() || defaultNote,
      condition,
    });
    onClose();
  };

  const actionVerb = condition === 'written_off' ? 'Списать' : 'Принять';
  const confirmLabel = isPartial
    ? `${actionVerb} ${quantity} ${unitLabel}`
    : `${actionVerb} всё (${quantity} ${unitLabel})`;

  return (
    <Modal
      isOpen={Boolean(item)}
      onClose={onClose}
      title="Приёмка оборудования"
      subtitle="Укажите, сколько единиц возвращают на склад"
      icon={<RotateCcw className="w-5 h-5" />}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            id="btn-confirm-partial-return"
            type="button"
            onClick={() => handleSubmit()}
            className={`px-5 py-2.5 text-xs sm:text-sm font-bold text-white rounded-xl transition-colors cursor-pointer shadow-xs ${
              condition === 'written_off'
                ? 'bg-red-600 hover:bg-red-700'
                : condition === 'maintenance'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Карточка позиции */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-semibold text-blue-800">
                  {item.inventoryNumber}
                </span>
                <span className="font-bold text-sm text-slate-900">
                  {item.equipmentName}
                </span>
              </div>
              {(item.model || item.serialNumber) && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {[item.model, item.serialNumber ? `S/N: ${item.serialNumber}` : '']
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>
          <div className="pt-1.5 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs text-slate-600">
            <span className="truncate">
              У сотрудника:{' '}
              <strong className="text-slate-900">{item.employeeName}</strong>
            </span>
            <span className="tabular-nums shrink-0 font-semibold text-slate-900">
              На руках: {maxQty} {unitLabel}
            </span>
          </div>
        </div>

        {/* Количество к возврату */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="return-qty-input"
              className="text-xs font-semibold text-slate-700"
            >
              Сколько {condition === 'written_off' ? 'списать' : 'принять сейчас'}
            </label>
            <div className="flex items-center gap-1.5">
              {quickPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setClamped(preset)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    quantity === preset
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {preset === maxQty ? `Все (${preset})` : preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setClamped(quantity - 1)}
              disabled={quantity <= 1}
              aria-label="Уменьшить количество"
              className="w-11 h-11 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-slate-800 cursor-pointer shrink-0 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>

            <input
              id="return-qty-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={maxQty}
              value={qtyInput}
              onChange={(e) => handleInputChange(e.target.value)}
              onBlur={handleInputBlur}
              className="flex-1 h-11 text-center text-lg font-bold font-mono tabular-nums text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-hidden"
            />

            <button
              type="button"
              onClick={() => setClamped(quantity + 1)}
              disabled={quantity >= maxQty}
              aria-label="Увеличить количество"
              className="w-11 h-11 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-lg font-semibold text-slate-800 cursor-pointer shrink-0 transition-colors"
            >
              +
            </button>
          </div>

          <p className="text-xs text-slate-600 tabular-nums">
            {isPartial ? (
              <>
                {condition === 'written_off' ? 'Спишется' : 'Вернётся на склад'}:{' '}
                <strong className="text-slate-900">
                  {quantity} {unitLabel}
                </strong>
                <span aria-hidden="true"> · </span>
                Останется у сотрудника:{' '}
                <strong className="text-amber-700">
                  {remaining} {unitLabel}
                </strong>
              </>
            ) : (
              <>
                Позиция будет полностью{' '}
                {condition === 'written_off' ? 'списана' : 'возвращена на склад'} (
                {maxQty} {unitLabel})
              </>
            )}
          </p>
        </div>

        {/* Состояние */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-slate-700">
            Состояние при приёмке
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
            {CONDITION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCondition(opt.value)}
                className={`py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  condition === opt.value
                    ? opt.value === 'written_off'
                      ? 'bg-white text-red-700 shadow-2xs'
                      : opt.value === 'maintenance'
                        ? 'bg-white text-amber-700 shadow-2xs'
                        : 'bg-white text-emerald-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Примечание */}
        <div>
          <label
            htmlFor="return-note-input"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Примечание (необязательно)
          </label>
          <input
            id="return-note-input"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isPartial
                ? `Например: вернул ${quantity} из ${maxQty} ${unitLabel}`
                : 'Комментарий к приёмке...'
            }
            className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-hidden"
          />
        </div>
      </form>
    </Modal>
  );
}