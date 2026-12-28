import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { MapPin } from 'lucide-react';

/**
 * Autocomplete field for French cities using the official geo.api.gouv.fr API.
 * Covers all municipalities (communes) in France.
 */
/**
 * onChange(nom: string) — called with just the city name for backward compatibility.
 * onSelectFull({ nom, codePostal }) — optional, called with full info when user picks from dropdown.
 */
export default function CityAutocomplete({ value, onChange, onSelectFull, placeholder, className }) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState(value || '');
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  // Sync inputValue when value prop changes externally
  useEffect(() => { setInputValue(value || ''); }, [value]);

  const fetchSuggestions = useCallback(async (query) => {
    if (query.length < 2) { setSuggestions([]); setOpen(false); return; }
    setLoading(true);
    const url = `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(query)}&fields=nom,codesPostaux,codeDepartement&boost=population&limit=8`;
    const res = await fetch(url);
    const data = await res.json();
    const items = data.map(c => ({
      label: `${c.nom} (${c.codesPostaux?.[0] || c.codeDepartement})`,
      nom: c.nom,
      codePostal: c.codesPostaux?.[0] || '',
    }));
    setSuggestions(items);
    setOpen(items.length > 0);
    setLoading(false);
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(inputValue || ''), 250);
    return () => clearTimeout(debounceRef.current);
  }, [inputValue, fetchSuggestions]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const selectedRef = useRef(null);

  const handleSelect = (item) => {
    selectedRef.current = item;
    setInputValue(item.nom);
    onChange(item.nom);
    if (onSelectFull) onSelectFull({ nom: item.nom, codePostal: item.codePostal });
    setSuggestions([]);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <Input
        value={inputValue}
        onChange={e => { setInputValue(e.target.value); onChange(e.target.value); }}
        placeholder={placeholder}
        className={className}
        autoComplete="off"
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
      />
      {open && suggestions.length > 0 && (
        <div className="absolute z-[200] top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg overflow-hidden">
          {suggestions.map((item, i) => (
            <button
              key={i}
              type="button"
              onMouseDown={e => { e.preventDefault(); handleSelect(item); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
              <span className="text-foreground">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}