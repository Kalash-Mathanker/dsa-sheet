import { useEffect, useRef, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { TOPICS, TOPIC_META } from "../constants/topics";
import TopicIcon from "./TopicIcon";

/**
 * Icon-only topic switcher dropdown placed beside the topic banner across all viewports.
 */
export default function TopicBar({ activeTopic, countsByTopic, onSelect }) {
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

  return (
    <div className="relative shrink-0" ref={wrapRef}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch topic"
        title="All topics"
        onClick={() => setOpen((p) => !p)}
        className={[
          "inline-flex h-full w-12 cursor-pointer items-center justify-center rounded-xl border bg-surface transition-colors",
          open
            ? "border-accent bg-accent-soft text-accent"
            : "border-line text-muted hover:border-accent hover:text-ink",
        ].join(" ")}
      >
        <LayoutGrid size={17} aria-hidden="true" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Topics"
          className="absolute right-0 z-20 m-0 mt-1.5 max-h-80 w-[min(280px,calc(100vw-40px))] list-none overflow-auto rounded-xl border border-line bg-surface p-1.5 shadow-lg"
        >
          {TOPICS.map((t) => {
            const count = countsByTopic[t] || 0;
            const active = t === activeTopic;
            const meta = TOPIC_META[t];
            return (
              <li key={t} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(t);
                    setOpen(false);
                  }}
                  className={[
                    "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border-0 px-2.5 py-2 text-left text-sm transition-colors",
                    active
                      ? "bg-accent-soft font-medium text-accent"
                      : count === 0
                        ? "bg-transparent text-muted hover:bg-surface-2 hover:text-ink"
                        : "bg-transparent text-ink hover:bg-surface-2",
                  ].join(" ")}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <TopicIcon
                      name={meta?.icon}
                      size={14}
                      className={active ? "shrink-0 text-accent" : "shrink-0 text-muted"}
                    />
                    <span className="truncate">{t}</span>
                  </span>
                  {count > 0 && (
                    <span className="shrink-0 rounded-full bg-surface-2 px-1.5 py-0.5 text-xs font-medium tabular-nums text-muted">
                      {count}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
