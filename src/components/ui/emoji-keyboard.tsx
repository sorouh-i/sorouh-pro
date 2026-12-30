"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import { Search, X, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EMOJI_CATEGORIES,
  RECENT_KEY,
  MAX_RECENT,
  DEFAULT_TAB,
  type EmojiItem,
} from "@/lib/emoji-data";

type Props = {
  onPick: (emoji: string) => void;
  onClose: () => void;
  className?: string;
};

type CatKey = keyof typeof EMOJI_CATEGORIES;
type TabKey = "recent" | CatKey;

export function EmojiKeyboard({ onPick, onClose, className }: Props) {
  const [tab, setTab] = useState<TabKey>(DEFAULT_TAB as TabKey);
  const [search, setSearch] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {}
    setTimeout(() => searchRef.current?.focus(), 100);
  }, []);

  useEffect(() => {
    if (gridRef.current) gridRef.current.scrollTop = 0;
  }, [tab, search]);

  function pickEmoji(emoji: string) {
    onPick(emoji);
    const next = [emoji, ...recent.filter((e) => e !== emoji)].slice(0, MAX_RECENT);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {}
  }

  const filtered = useMemo<EmojiItem[]>(() => {
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      const out: EmojiItem[] = [];
      Object.values(EMOJI_CATEGORIES).forEach((cat) => {
        cat.emojis.forEach((it) => {
          if (it.name.toLowerCase().includes(q)) out.push(it);
        });
      });
      return out.slice(0, 200);
    }
    if (tab === "recent") {
      return recent.map((ch) => {
        for (const cat of Object.values(EMOJI_CATEGORIES)) {
          const found = cat.emojis.find((e) => e.char === ch);
          if (found) return found;
        }
        return { char: ch, name: "" };
      });
    }
    return EMOJI_CATEGORIES[tab as CatKey]?.emojis ?? [];
  }, [tab, search, recent]);

  const cats = Object.entries(EMOJI_CATEGORIES) as [
    CatKey,
    (typeof EMOJI_CATEGORIES)[CatKey]
  ][];

  return (
    <div
      className={cn(
        "flex flex-col bg-slate-100 dark:bg-slate-950 border-t border-slate-300 dark:border-slate-800",
        className
      )}
      role="region"
    >
      <div className="flex items-center gap-1 px-2 py-1.5 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="relative flex-1">
          <Search className="absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pr-7 pl-2 py-1 text-xs focus:border-emerald-500 focus:outline-none dark:text-white"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute left-1.5 top-1/2 -translate-y-1/2 rounded text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 p-0.5"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={gridRef}
        className="flex-1 min-h-0 overflow-y-auto grid grid-cols-8 gap-0 p-1.5 auto-rows-min"
      >
        {filtered.length === 0 ? (
          <div className="col-span-8 py-8 text-center text-xs text-slate-400">
            {search ? "No results" : tab === "recent" ? "No recent" : "No emojis"}
          </div>
        ) : (
          filtered.map((item, i) => (
            <button
              key={`${item.char}-${i}`}
              onClick={() => pickEmoji(item.char)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[22px] transition-colors hover:bg-slate-200 dark:hover:bg-slate-800 active:bg-slate-300 dark:active:bg-slate-700"
              aria-label={item.name || item.char}
              title={item.name || item.char}
            >
              {item.char}
            </button>
          ))
        )}
      </div>

      {!search && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <div className="flex flex-nowrap overflow-x-auto px-1 py-1">
            {recent.length > 0 && (
              <button
                onClick={() => setTab("recent")}
                aria-label="Recent"
                className={cn(
                  "shrink-0 flex h-8 w-8 items-center justify-center rounded-md transition-all",
                  tab === "recent"
                    ? "bg-emerald-100 dark:bg-emerald-900/50 scale-105"
                    : "opacity-60 hover:opacity-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <Clock className="h-4 w-4" />
              </button>
            )}
            {cats.map(([key, cat]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                aria-label={cat.label}
                className={cn(
                  "shrink-0 flex h-8 w-8 items-center justify-center rounded-md text-lg transition-all",
                  tab === key
                    ? "bg-emerald-100 dark:bg-emerald-900/50 scale-105"
                    : "opacity-60 hover:opacity-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                {cat.icon}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}