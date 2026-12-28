/**
 * MobileSelect – uses a native <select> on touch devices (iOS bottom-sheet feel),
 * falls back to the shadcn Select on desktop.
 */
import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function useIsMobile() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
}

/**
 * @param {Object} props
 * @param {string} props.value
 * @param {Function} props.onValueChange
 * @param {string} [props.placeholder]
 * @param {{ value: string, label: string }[]} props.options
 * @param {string} [props.className]
 */
export function MobileSelect({ value, onValueChange, placeholder, options = [], className = '' }) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <select
        value={value || ''}
        onChange={e => onValueChange(e.target.value)}
        className={`flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        style={{ minHeight: 44 }}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  }

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map(o => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}