import React, { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { SearchSuggestItem } from "@urticketbuddy/contracts";
import { cn } from "@/lib/format";
import { useDebouncedValue, useSearchSuggestions } from "./searchApi";

export interface SearchBarProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: (query: string) => void;
  onSelectSuggestion?: (item: SearchSuggestItem) => void;
  placeholder?: string;
  debounceMs?: number;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onSelectSuggestion,
  placeholder = "Search concerts, sports, venues, or cities...",
  debounceMs = 250,
  className = "",
}: SearchBarProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const debouncedQuery = useDebouncedValue(value, debounceMs);
  const { data, isFetching } = useSearchSuggestions(debouncedQuery, isOpen);
  const suggestions = data?.suggestions ?? [];
  const showDropdown = isOpen && debouncedQuery.trim().length > 0;

  useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedQuery, suggestions.length]);

  useEffect(() => {
    const handleSlashShortcut = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", handleSlashShortcut);
    return () => window.removeEventListener("keydown", handleSlashShortcut);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const chooseSuggestion = (item: SearchSuggestItem) => {
    onChange(item.title);
    setIsOpen(false);
    setActiveIndex(-1);
    if (onSelectSuggestion) {
      onSelectSuggestion(item);
    } else {
      onSubmit(item.title);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      if (!showDropdown || suggestions.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      if (!showDropdown || suggestions.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
        chooseSuggestion(suggestions[activeIndex]);
      } else {
        setIsOpen(false);
        onSubmit(value.trim());
      }
    } else if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const activeOptionId =
    activeIndex >= 0 && suggestions[activeIndex]
      ? `${listboxId}-option-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-content-muted"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search events"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="h-11 w-full rounded border border-border bg-surface-elevated pl-10 pr-10 text-sm text-content shadow-sm transition-colors placeholder:text-content-muted/80 hover:border-content/40 focus:border-content focus:outline-none focus:ring-[3px] focus:ring-accent-fill/25"
        />
        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onChange("");
              setIsOpen(false);
              onSubmit("");
            }}
            className="focus-ring absolute right-2 rounded-sm p-1 text-content-muted hover:bg-content/[0.08] hover:text-content"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 hidden rounded-sm border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-content-muted sm:inline-block"
          >
            /
          </kbd>
        )}
      </div>

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute z-30 mt-1.5 max-h-72 w-full divide-y divide-border overflow-auto rounded-md border border-border-strong bg-surface-elevated shadow-lg"
        >
          {isFetching && suggestions.length === 0 ? (
            <li className="px-3.5 py-2.5 font-mono text-xs text-content-muted">
              Searching suggestions...
            </li>
          ) : suggestions.length === 0 ? (
            <li className="px-3.5 py-2.5 font-mono text-xs text-content-muted">
              No matching suggestions
            </li>
          ) : (
            suggestions.map((item, index) => {
              const isSelected = index === activeIndex;
              return (
                <li
                  key={item.id}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    chooseSuggestion(item);
                  }}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-sm transition-colors",
                    isSelected
                      ? "bg-content text-surface"
                      : "text-content hover:bg-content/[0.04]",
                  )}
                >
                  <span className="truncate font-semibold">{item.title}</span>
                  <span
                    className={cn(
                      "shrink-0 font-mono text-xs uppercase tracking-label",
                      isSelected ? "text-surface/75" : "text-content-muted",
                    )}
                  >
                    {item.city}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
