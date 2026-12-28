import React, { type ChangeEvent, type FormEvent, type ReactNode, type RefObject } from 'react';

interface BaseFieldProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string | null;
}

interface TextInputProps extends BaseFieldProps {
  type?: 'text' | 'url';
  value: string;
  placeholder?: string;
  onInput: (value: string) => void;
}

export function TextInput({
  id,
  label,
  hint,
  error,
  type = 'text',
  value,
  placeholder,
  onInput,
}: TextInputProps) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-[12px] font-bold text-ink">
          {label}
        </label>
        {hint}
      </div>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onInput={(e: FormEvent<HTMLInputElement>) =>
          onInput((e.target as HTMLInputElement).value)
        }
        className={`mt-1 h-9 w-full rounded-md border bg-white px-3 text-[13px] text-ink transition-colors placeholder:text-muted/70 focus:border-brown focus:outline-none ${
          error ? 'border-brown' : 'border-line'
        }`}
      />
      {error && <p className="mt-1 text-[11px] font-bold text-brown">{error}</p>}
    </div>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps extends BaseFieldProps {
  value: string;
  options: SelectOption[];
  selectRef?: RefObject<HTMLSelectElement>;
  onChange: (value: string) => void;
}

export function SelectInput({
  id,
  label,
  hint,
  error,
  value,
  options,
  selectRef,
  onChange,
}: SelectInputProps) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-[12px] font-bold text-ink">
          {label}
        </label>
        {hint}
      </div>
      <div className="relative mt-1">
        <select
          id={id}
          ref={selectRef}
          value={value}
          onChange={(e: ChangeEvent<HTMLSelectElement>) =>
            onChange((e.target as HTMLSelectElement).value)
          }
          className={`h-9 w-full cursor-pointer appearance-none rounded-md border bg-white pl-3 pr-9 text-[13px] text-ink transition-colors focus:border-brown focus:outline-none ${
            error ? 'border-brown' : 'border-line'
          }`}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span
          className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-muted"
          aria-hidden="true"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      {error && <p className="mt-1 text-[11px] font-bold text-brown">{error}</p>}
    </div>
  );
}

interface TextAreaInputProps extends BaseFieldProps {
  value: string;
  rows?: number;
  placeholder?: string;
  onInput: (value: string) => void;
}

export function TextAreaInput({
  id,
  label,
  hint,
  error,
  value,
  rows = 4,
  placeholder,
  onInput,
}: TextAreaInputProps) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-[12px] font-bold text-ink">
          {label}
        </label>
        {hint}
      </div>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onInput={(e: FormEvent<HTMLTextAreaElement>) =>
          onInput((e.target as HTMLTextAreaElement).value)
        }
        className={`mt-1 w-full rounded-md border bg-white p-3 text-[13px] leading-[19px] text-ink transition-colors placeholder:text-muted/70 focus:border-brown focus:outline-none ${
          error ? 'border-brown' : 'border-line'
        }`}
      />
      {error && <p className="mt-1 text-[11px] font-bold text-brown">{error}</p>}
    </div>
  );
}
