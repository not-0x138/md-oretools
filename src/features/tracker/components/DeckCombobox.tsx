import { ChevronDown, Pin, Plus, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import {
  filterAndSortDeckOptions,
  normalizeDeckSearchText,
  type SearchableDeckOption,
} from "../domain/deckSearch";

interface DeckComboboxProps {
  id?: string;
  valueLabel: string;
  placeholder?: string;
  options: readonly SearchableDeckOption[];
  onSelect: (option: SearchableDeckOption) => void;
  onCreateNew?: (name: string) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}

/**
 * クリックで直下にポップオーバーを開き、検索入力へ即フォーカスするデッキ選択 UI。
 * 名前・短縮入力（エイリアス）で絞り込み、未登録時は最上段に「＋新規追加」を表示する。
 */
export function DeckCombobox({
  id,
  valueLabel,
  placeholder = "選択または検索...",
  options,
  onSelect,
  onCreateNew,
  disabled = false,
  className,
}: DeckComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();

  const filteredOptions = useMemo(
    () => filterAndSortDeckOptions(options, query),
    [options, query],
  );

  const trimmedQuery = query.trim();
  const canCreateNew = useMemo(() => {
    if (!onCreateNew || !trimmedQuery) {
      return false;
    }
    const norm = normalizeDeckSearchText(trimmedQuery);
    return !options.some((opt) => normalizeDeckSearchText(opt.name) === norm);
  }, [onCreateNew, options, trimmedQuery]);

  const totalItems = filteredOptions.length + (canCreateNew ? 1 : 0);

  useEffect(() => {
    if (!open) {
      return;
    }
    setHighlightedIndex(0);
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        containerRef.current &&
        target &&
        !containerRef.current.contains(target)
      ) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  const closePopover = (restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    if (restoreFocus) {
      window.setTimeout(() => {
        triggerRef.current?.focus();
      }, 0);
    }
  };

  const handleChooseIndex = async (index: number) => {
    if (canCreateNew && index === 0) {
      const nextName = trimmedQuery;
      closePopover(true);
      await onCreateNew?.(nextName);
      return;
    }
    const optIndex = canCreateNew ? index - 1 : index;
    const picked = filteredOptions[optIndex];
    if (picked) {
      onSelect(picked);
      closePopover(true);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closePopover(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (totalItems > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalItems);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (totalItems > 0) {
        setHighlightedIndex((prev) => (prev - 1 + totalItems) % totalItems);
      }
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (totalItems > 0) {
        void handleChooseIndex(highlightedIndex);
      }
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-1 text-left text-sm shadow-sm transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          !valueLabel && "text-muted-foreground",
        )}
      >
        <span className="truncate">{valueLabel || placeholder}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-1 overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-xl">
          <div className="flex items-center gap-1.5 border-b border-border px-2.5 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="名前・短縮名で検索..."
              className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>

          <div
            id={listboxId}
            role="listbox"
            className="max-h-60 overflow-y-auto p-1 text-xs"
          >
            {canCreateNew && (
              <button
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={highlightedIndex === 0}
                onMouseEnter={() => setHighlightedIndex(0)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  void handleChooseIndex(0);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-1.5 rounded-sm px-2.5 py-2 text-left font-medium text-primary",
                  highlightedIndex === 0 && "bg-primary/15",
                )}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">新規追加: {trimmedQuery}</span>
              </button>
            )}

            {filteredOptions.length === 0 && !canCreateNew ? (
              <div className="px-2.5 py-4 text-center text-muted-foreground">
                該当する候補がありません
              </div>
            ) : (
              filteredOptions.map((option, idx) => {
                const itemIndex = canCreateNew ? idx + 1 : idx;
                const isHighlighted = highlightedIndex === itemIndex;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={isHighlighted}
                    onMouseEnter={() => setHighlightedIndex(itemIndex)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      void handleChooseIndex(itemIndex);
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left",
                      isHighlighted && "bg-accent text-accent-foreground",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      {option.pinned && (
                        <Pin className="h-3 w-3 shrink-0 text-amber-400" />
                      )}
                      <span className="truncate font-medium">
                        {option.name}
                      </span>
                      {option.fixed && (
                        <span className="shrink-0 rounded bg-secondary px-1 py-0.5 text-[10px] text-muted-foreground">
                          固定
                        </span>
                      )}
                    </div>
                    {option.aliases.length > 0 && (
                      <span className="max-w-28 shrink-0 truncate text-[10px] text-muted-foreground">
                        {option.aliases.join(" / ")}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
