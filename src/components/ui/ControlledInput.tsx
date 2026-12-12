import React, { useEffect, useRef } from 'react';

interface ControlledInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  inputClassName?: string;
  autoCapitalize?: string;
}

export function ControlledInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  required,
  inputClassName = '',
  autoCapitalize = 'sentences',
}: ControlledInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastValRef = useRef(value || '');

  useEffect(() => {
    const el = inputRef.current;
    if (el && document.activeElement !== el && el.value !== value) {
      el.value = value;
      lastValRef.current = value;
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
    el.addEventListener('blur', sync);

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
      el.removeEventListener('blur', sync);
    };
  }, []);

  return (
    <input
      ref={inputRef}
      type={type}
      defaultValue={value}
      placeholder={placeholder}
      required={required}
      autoCapitalize={autoCapitalize}
      autoCorrect={type === 'email' ? 'off' : 'on'}
      autoComplete="off"
      spellCheck={true}
      className={`w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 outline-hidden ${inputClassName}`}
    />
  );
}
