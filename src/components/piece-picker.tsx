import { useState } from "react";
import { Check, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { DisplayItem } from "./wardrobe-forms";

/** Photo tiles to tap, with the chosen pieces always in view above them. */
export function PiecePicker({
  items,
  selected,
  onChange,
}: {
  items: DisplayItem[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const { t } = useI18n();
  const [category, setCategory] = useState("All items");
  const [query, setQuery] = useState("");
  const categories = [...new Set(items.map((i) => i.category))];
  const shown = items.filter(
    (i) =>
      (category === "All items" || i.category === category) &&
      i.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  if (!items.length) return <p className="field-hint">{t.add.noItems}</p>;
  return (
    <div className="piece-picker">
      <div className="chosen-pieces">
        {selected.length === 0 && <span>{t.add.piecesHint}</span>}
        {selected.map((id) => {
          const item = items.find((i) => i.id === id);
          return (
            item && (
              <button
                type="button"
                key={id}
                aria-label={t.add.removePiece(item.name)}
                onClick={() => toggle(id)}
              >
                <img src={item.image} alt="" />
                <X size={12} aria-hidden />
              </button>
            )
          );
        })}
      </div>
      {items.length > 9 && (
        <div className="search-box">
          <Search size={16} />
          <input
            aria-label={t.locker.search}
            placeholder={t.locker.searchItems}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault(); // would save the outfit
            }}
          />
        </div>
      )}
      {categories.length > 1 && (
        <div className="piece-categories">
          {["All items", ...categories].map((c) => (
            <button
              type="button"
              key={c}
              aria-pressed={c === category}
              onClick={() => setCategory(c)}
            >
              {t.categories[c] ?? c}
            </button>
          ))}
        </div>
      )}
      <div className="piece-grid">
        {shown.map((i) => (
          <button
            type="button"
            key={i.id}
            aria-pressed={selected.includes(i.id)}
            onClick={() => toggle(i.id)}
          >
            <img src={i.image} alt="" loading="lazy" />
            <span>{i.name}</span>
            {selected.includes(i.id) && (
              <span className="piece-check" aria-hidden>
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </button>
        ))}
      </div>
      {!shown.length && <p className="field-hint">{t.locker.emptyText}</p>}
    </div>
  );
}
