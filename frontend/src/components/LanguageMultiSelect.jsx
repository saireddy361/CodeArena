import { useMemo, useState } from "react";
import { LANGUAGE_OPTIONS } from "../api/assessmentApi";

/**
 * Searchable multi-select for assessment allowed languages.
 * @param {{ value: string[], onChange: (langs: string[]) => void, options?: string[] }} props
 */
export default function LanguageMultiSelect({
  value = [],
  onChange,
  options = LANGUAGE_OPTIONS,
}) {
  const [query, setQuery] = useState("");
  const selected = new Set(value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, query]);

  const toggle = (lang) => {
    const next = new Set(selected);
    if (next.has(lang)) next.delete(lang);
    else next.add(lang);
    onChange(Array.from(next));
  };

  return (
    <div className="lang-multi">
      <input
        type="search"
        className="form-control"
        placeholder="Search languages (e.g. Java)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search languages"
      />
      <div className="lang-multi-list" role="group" aria-label="Allowed languages">
        {filtered.map((lang) => (
          <label key={lang} className="lang-multi-item">
            <input
              type="checkbox"
              checked={selected.has(lang)}
              onChange={() => toggle(lang)}
            />
            <span>{lang}</span>
          </label>
        ))}
        {!filtered.length && (
          <p className="text-muted" style={{ margin: 0, padding: 8 }}>
            No languages match “{query}”
          </p>
        )}
      </div>
      {value.length > 0 && (
        <div className="lang-multi-selected">
          {value.map((l) => (
            <button
              key={l}
              type="button"
              className="lang-chip"
              onClick={() => toggle(l)}
              title="Remove"
            >
              {l} ×
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
