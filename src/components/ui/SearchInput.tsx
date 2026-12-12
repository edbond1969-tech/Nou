import React, { useEffect, useRef } from 'react';
import { LucideIcon, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon: LucideIcon;
  label?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  icon: Icon,
  label,
}: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastValRef = useRef(value || '');

  useEffect(() => {
    const el = inputRef.current;
    if (el && value === '' && el.value !== '') {
      el.value = '';
      lastValRef.current = '';
    }
  }, [value]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    const sync = () => {
      const next = el.value;
      if (next !== lastValRef.current) {
        lastValRef.current = next;
        onChangeRef.current(next);
      }
    };

    el.addEventListener('input', sync);
    el.addEventListener('compositionend', sync);
    el.addEventListener('keyup', sync);
    el.addEventListener('change', sync);
    el.addEventListener('paste', sync);
    el.addEventListener('cut', sync);

    let rafId: number | null = null;
    let stopped = false;
    const loop = () => {
      if (!stopped) {
        sync();
        rafId = requestAnimationFrame(loop);
      }
    };
    rafId = requestAnimationFrame(loop);
    const intervalId = setInterval(sync, 100);

    return () => {
      stopped = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      clearInterval(intervalId);
      el.removeEventListener('input', sync);
      el.removeEventListener('compositionend', sync);
      el.removeEventListener('keyup', sync);
      el.removeEventListener('change', sync);
      el.removeEventListener('paste', sync);
      el.removeEventListener('cut', sync);
    };
  }, []);

  const handleClear = () => {
    const el = inputRef.current;
    if (el) el.value = '';
    lastValRef.current = '';
    onChange('');
    el?.focus();
  };

  return (
    <div>
      {label && (
        <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <Icon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          defaultValue={value}
          placeholder={placeholder}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          className="w-full pl-9 pr-9 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-hidden"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
            title="Очистить"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
