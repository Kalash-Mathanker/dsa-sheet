import { CheckCircle2 } from "lucide-react";
import { DIFFICULTY_BADGE } from "../constants/ui";
import { TagBadge } from "./TagBadge";

/**
 * Renders numbered revision cards for the active topic's filtered questions.
 */
export default function QuestionList({ items, totalInTopic, activeTopic, onSelect }) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface px-5 py-7 text-center text-sm text-muted">
        {totalInTopic === 0
          ? `No questions in ${activeTopic} yet.`
          : "No matching questions for the current filter."}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:gap-3">
      {items.map((x, idx) => (
        <button
          key={x.id}
          type="button"
          onClick={() => onSelect(x.id)}
          className="grid w-full min-w-0 cursor-pointer gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-left transition duration-150 hover:-translate-y-px hover:border-accent sm:gap-3 sm:px-5 sm:py-[18px] motion-reduce:transition-none"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-baseline gap-2.5">
              <span className="shrink-0 text-xs font-medium tabular-nums text-muted">
                {String(idx + 1).padStart(2, "0")}.
              </span>
              <span className="text-base font-semibold tracking-tight [font-family:var(--font-heading)]">
                {x.title}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {x.revised && (
                <span
                  title="Revised"
                  aria-label="Revised"
                  className="inline-flex items-center justify-center rounded-full bg-easy-bg p-1 text-easy"
                >
                  <CheckCircle2 size={12} aria-hidden="true" />
                </span>
              )}
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${DIFFICULTY_BADGE[x.difficulty] || ""}`}
              >
                {x.difficulty}
              </span>
            </div>
          </div>

          {x.crux && (
            <p className="m-0 hidden text-sm leading-relaxed text-muted sm:line-clamp-2">{x.crux}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line/70 pt-2 sm:pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(x.tags || []).map((g) => (
                <TagBadge key={g} tag={g} />
              ))}
            </div>
            {(x.time || x.space) && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                {x.time && (
                  <span className="rounded-md bg-surface-2 px-2 py-0.5">
                    Time <span className="font-mono font-medium text-ink">{x.time}</span>
                  </span>
                )}
                {x.space && (
                  <span className="rounded-md bg-surface-2 px-2 py-0.5">
                    Space <span className="font-mono font-medium text-ink">{x.space}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}
