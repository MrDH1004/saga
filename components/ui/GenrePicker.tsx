"use client";

import { useState } from "react";
import { GENRE_CATEGORIES } from "@/lib/constants/genres";

type Props = {
  selected: string[];
  onChange: (genres: string[]) => void;
  max?: number;
};

export default function GenrePicker({ selected, onChange, max = 5 }: Props) {
  const [activeCategory, setActiveCategory] = useState<string>(
    GENRE_CATEGORIES[0].label
  );

  function toggle(sub: string) {
    if (selected.includes(sub)) {
      onChange(selected.filter((g) => g !== sub));
    } else {
      if (selected.length >= max) return;
      onChange([...selected, sub]);
    }
  }

  const currentSubs = GENRE_CATEGORIES.find((c) => c.label === activeCategory)?.sub ?? [];

  return (
    <div className="flex flex-col gap-3">
      {/* 대분류 탭 — 가로 스크롤 */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {GENRE_CATEGORIES.map((cat) => {
          const hasSelected = cat.sub.some((s) => selected.includes(s));
          const isActive = cat.label === activeCategory;
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => setActiveCategory(cat.label)}
              className={[
                "shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors whitespace-nowrap",
                isActive
                  ? "bg-red text-white border-red"
                  : hasSelected
                  ? "bg-red/10 border-red/40 text-red"
                  : "bg-bg border-bg3 text-t2 hover:border-t2/50 hover:text-t1",
              ].join(" ")}
            >
              {cat.label}
              {hasSelected && !isActive && (
                <span className="ml-1 font-bold">
                  ({cat.sub.filter((s) => selected.includes(s)).length})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 소분류 */}
      <div className="flex flex-wrap gap-2">
        {currentSubs.map((sub) => {
          const checked = selected.includes(sub);
          const disabled = !checked && selected.length >= max;
          return (
            <button
              key={sub}
              type="button"
              onClick={() => toggle(sub)}
              disabled={disabled}
              className={[
                "text-xs px-3 py-1.5 rounded-full border transition-colors",
                checked
                  ? "bg-red/20 border-red/50 text-red font-medium"
                  : disabled
                  ? "bg-bg border-bg3 text-t2/40 cursor-not-allowed"
                  : "bg-bg border-bg3 text-t2 hover:border-t2/50 hover:text-t1",
              ].join(" ")}
            >
              {sub}
            </button>
          );
        })}
      </div>

      {/* 선택된 장르 + 안내 */}
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {selected.map((g) => (
            <span
              key={g}
              className="inline-flex items-center gap-1 text-xs bg-red/10 text-red border border-red/30 px-2 py-0.5 rounded-full"
            >
              {g}
              <button
                type="button"
                onClick={() => toggle(g)}
                className="hover:text-red/70 transition-colors"
                aria-label={`${g} 제거`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <span className="text-xs text-t2 shrink-0 ml-2">
          {selected.length} / {max}
        </span>
      </div>
    </div>
  );
}
