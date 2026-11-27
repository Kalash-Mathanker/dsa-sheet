import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, SlidersHorizontal, Tag } from "lucide-react";
import { DIFFICULTY_LEVELS } from "../constants/questions";

const DIFFICULTY_DOT = {
  Easy: "bg-easy",
  Medium: "bg-med",
  Hard: "bg-hard",
};

function useDismissibleMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, wrapRef };
}

/**
 * Mobile icon dropdown for difficulty filtering with an active color dot (no dot for All).
 */
function DifficultyMobileDropdown({ value, onChange }) {
  const { open, setOpen, wrapRef } = useDismissibleMenu();
  const activeDot = DIFFICULTY_DOT[value];

  return (
    <div className="relative shrink-0 sm:hidden" ref={wrapRef}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={value ? `Difficulty: ${value}` : "Filter by difficulty"}
        title={value || "All levels"}
        onClick={() => setOpen((p) => !p)}
        className={[
          "relative inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[9px] border bg-surface transition-colors",
          open
            ? "border-accent text-ink"
            : "border-line text-muted hover:border-accent hover:text-ink",
        ].join(" ")}
      >
        <SlidersHorizontal size={15} aria-hidden="true" />
        {activeDot && (
          <span
            className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${activeDot}`}
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Difficulty options"
          className="absolute right-0 z-20 m-0 mt-1.5 min-w-[140px] list-none rounded-[10px] border border-line bg-surface p-1 shadow-lg"
        >
          {DIFFICULTY_LEVELS.map((lvl) => {
            const selected = lvl === value;
            const dot = DIFFICULTY_DOT[lvl];
            return (
              <li key={lvl || "__all__"} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(lvl);
                    setOpen(false);
                  }}
                  className={[
                    "flex w-full cursor-pointer items-center gap-2 rounded-md border-0 px-2.5 py-1.5 text-left text-sm transition-colors",
                    selected
                      ? "bg-accent-soft font-medium text-accent"
                      : "bg-transparent text-ink hover:bg-surface-2",
                  ].join(" ")}
                >
                  {dot && <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />}
                  <span>{lvl || "All"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Theme-styled dropdown menu for tag filtering (icon-only on mobile, labeled on desktop).
 */
function TagDropdown({ value, tags, onChange }) {
  const { open, setOpen, wrapRef } = useDismissibleMenu();
  const options = ["", ...tags];

  return (
    <div className="relative shrink-0" ref={wrapRef}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={value ? `Tag: ${value}` : "Filter by tag"}
        title={value || "All tags"}
        onClick={() => setOpen((p) => !p)}
        className={[
          "inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center gap-2 rounded-[9px] border bg-surface text-sm transition-colors sm:h-auto sm:w-auto sm:py-2 sm:pr-3 sm:pl-3.5",
          value
            ? "border-accent bg-accent-soft text-accent sm:bg-surface sm:text-ink"
            : open
              ? "border-accent text-ink"
              : "border-line text-muted hover:border-accent hover:text-ink sm:text-ink",
        ].join(" ")}
      >
        <Tag size={15} className="shrink-0 sm:hidden" aria-hidden="true" />
        <span className="hidden sm:inline">{value || "All tags"}</span>
        <ChevronDown
          size={15}
          className={`hidden text-muted transition-transform duration-150 sm:inline ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Tag options"
          className="absolute right-0 z-20 m-0 mt-1.5 max-h-60 min-w-[170px] list-none overflow-auto rounded-[10px] border border-line bg-surface p-1 shadow-lg"
        >
          {options.map((t) => {
            const selected = t === value;
            return (
              <li key={t || "__all__"} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(t);
                    setOpen(false);
                  }}
                  className={[
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border-0 px-2.5 py-1.5 text-left text-sm transition-colors",
                    selected
                      ? "bg-accent-soft font-medium text-accent"
                      : "bg-transparent text-ink hover:bg-surface-2",
                  ].join(" ")}
                >
                  <span className="truncate">{t || "All tags"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Search, difficulty filter, and tag dropdown for the active topic.
 */
export default function FilterBar({ filter, tags, onChange }) {
  return (
    <div className="flex items-center gap-2 sm:gap-2.5">
      <div className="relative min-w-0 flex-1">
        <Search
          size={15}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          placeholder="Filter by title, crux, or tag…"
          aria-label="Filter questions"
          value={filter.q}
          onChange={(e) => onChange({ ...filter, q: e.target.value })}
          className="w-full rounded-[9px] border border-line bg-surface py-2 pr-3 pl-9 text-sm"
        />
      </div>

      {/* Mobile difficulty icon dropdown */}
      <DifficultyMobileDropdown
        value={filter.d}
        onChange={(d) => onChange({ ...filter, d })}
      />

      {/* Desktop difficulty segmented tabs */}
      <div
        className="hidden shrink-0 gap-0.5 rounded-[9px] border border-line bg-surface p-0.5 sm:inline-flex"
        role="group"
        aria-label="Difficulty"
      >
        {DIFFICULTY_LEVELS.map((lvl) => (
          <button
            key={lvl || "all"}
            type="button"
            onClick={() => onChange({ ...filter, d: lvl })}
            className={[
              "cursor-pointer rounded-md border-0 px-2.5 py-1 text-sm font-medium transition-colors",
              filter.d === lvl ? "bg-accent-soft text-accent" : "bg-transparent text-muted hover:text-ink",
            ].join(" ")}
          >
            {lvl || "All"}
          </button>
        ))}
      </div>

      {tags.length > 0 && (
        <TagDropdown
          value={filter.t}
          tags={tags}
          onChange={(t) => onChange({ ...filter, t })}
        />
      )}
    </div>
  );
}
