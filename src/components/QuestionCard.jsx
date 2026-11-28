import { useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DIFFICULTY_BADGE } from "../constants/ui";
import { TagBadge } from "./TagBadge";
import ExampleBlock from "./ExampleBlock";
import CodeViewer from "./CodeViewer";

const Bullets = ({ title, items }) =>
  items && items.length ? (
    <div className="mt-4">
      <h3 className="m-0 mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
        {title}
      </h3>
      <ul className="m-0 list-disc space-y-1 pl-5 text-sm">
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </div>
  ) : null;

function CollapsibleSection({ title, count, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3 rounded-xl border border-line bg-canvas/70">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent px-3.5 py-2.5 text-left text-sm font-semibold text-ink"
      >
        <span className="flex items-center gap-2">
          <span>{title}</span>
          {count !== undefined && (
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium tabular-nums text-muted">
              {count}
            </span>
          )}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && <div className="border-t border-line px-3.5 py-3">{children}</div>}
    </div>
  );
}

/**
 * Unified DSA question card used for both the active foreground card and real data-filled
 * cards stacked underneath it. Displays a continuous bottom peek bar when tucked in the stack.
 */
export default function QuestionCard({
  q,
  cardNumber,
  scrollRef,
  isActive = true,
  peekOpacity,
  codeFullscreen = false,
  onToggleCodeFullscreen,
  isAdmin = false,
  onEdit,
  onDelete,
}) {
  const [tab, setTab] = useState(0);
  const sols = q.solutions || [];
  const s = sols[tab];
  const safeLink = /^https?:\/\//.test(q.link || "");
  const tabTime = s?.time || q.time;
  const tabSpace = s?.space || q.space;
  const tabApproach = s?.approach || q.approach || "";
  const examples = Array.isArray(q.examples) ? q.examples : [];

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl">
      <div
        ref={isActive ? scrollRef : undefined}
        className={[
          "flex-1 px-3.5 pt-3 pb-5 sm:px-5 sm:pt-3.5",
          isActive
            ? "touch-pan-y overflow-y-auto overscroll-y-contain"
            : "overflow-hidden select-none",
        ].join(" ")}
      >
        {/* Compact single-row Title + Link Icon + Difficulty + Revised + Admin Controls */}
        <div
          data-swipe-handle="true"
          className="flex items-start justify-between gap-2"
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <h2 className="m-0 text-lg font-semibold leading-snug tracking-tight text-ink sm:text-xl">
              {q.title}
            </h2>
            {safeLink && isActive && (
              <a
                href={q.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open problem"
                title="Open problem"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-accent"
              >
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
            {q.revised && (
              <span
                title="Revised"
                aria-label="Revised"
                className="inline-flex items-center justify-center rounded-full bg-easy-bg p-1 text-easy"
              >
                <CheckCircle2 size={12} aria-hidden="true" />
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${DIFFICULTY_BADGE[q.difficulty] || ""}`}
            >
              {q.difficulty}
            </span>
            {isAdmin && isActive && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit?.(q)}
                  aria-label="Edit question"
                  title="Edit question"
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-line bg-canvas text-muted transition-colors hover:border-accent hover:text-ink"
                >
                  <Pencil size={12} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete?.(q.id)}
                  aria-label="Delete question"
                  title="Delete question"
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-line bg-canvas text-muted transition-colors hover:border-hard hover:text-hard"
                >
                  <Trash2 size={12} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Compact Complexity & Tags row */}
        {((q.time || q.space) || (q.tags && q.tags.length > 0)) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {(q.time || q.space) && (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-muted sm:text-xs">
                Best{" "}
                <b className="font-mono font-medium text-ink">
                  {[q.time, q.space].filter(Boolean).join(" · ")}
                </b>
              </span>
            )}
            {(q.tags || []).map((g) => (
              <TagBadge key={g} tag={g} />
            ))}
          </div>
        )}

        {/* Code & Approach first */}
        <div className="mt-2.5">
          {s ? (
            <>
              <div className="mb-1.5 flex flex-wrap gap-1.5" role="tablist" aria-label="Approaches">
                {sols.map((v, i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={i === tab}
                    onClick={() => setTab(i)}
                    className={[
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:text-sm",
                      i === tab
                        ? "border-accent bg-accent text-accent-ink"
                        : "border-line bg-transparent text-ink hover:border-accent",
                    ].join(" ")}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <CodeViewer
                key={`${q.id}-${tab}`}
                code={s.code}
                language={s.language}
                time={tabTime}
                space={tabSpace}
                fullscreen={isActive ? codeFullscreen : false}
                onToggleFullscreen={isActive ? onToggleCodeFullscreen : () => {}}
              />

              {tabApproach && (
                <div className="mt-3 space-y-2 rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm leading-relaxed">
                  <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-muted">
                    Approach
                  </h3>
                  {tabApproach.split(/\n\n+/).map((p, i) => (
                    <p key={i} className="m-0">
                      {p}
                    </p>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              {q.approach && (
                <div className="space-y-2 rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm leading-relaxed">
                  <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-muted">
                    Approach
                  </h3>
                  {q.approach.split(/\n\n+/).map((p, i) => (
                    <p key={i} className="m-0">
                      {p}
                    </p>
                  ))}
                </div>
              )}
              <p className="mt-3 text-sm text-muted">No solutions added yet.</p>
            </>
          )}
        </div>

        {/* Crux below approach */}
        {q.crux && (
          <div className="mt-3 flex items-start gap-2 rounded-r-[10px] border-l-[3px] border-accent bg-canvas px-3 py-2.5 text-sm leading-snug">
            <Sparkles size={14} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <p className="m-0">{q.crux}</p>
          </div>
        )}

        {/* Edge cases and Follow-ups */}
        <Bullets title="Edge cases and mistakes" items={q.pitfalls} />
        <Bullets title="Follow-ups" items={q.followUps} />

        {/* Problem statement & Examples below edge cases and follow-ups */}
        {q.statement && (
          <CollapsibleSection title="Problem statement">
            <div className="space-y-2.5 text-sm leading-relaxed">
              {q.statement.split(/\n\n+/).map((p, i) => (
                <p key={i} className="m-0">
                  {p}
                </p>
              ))}
            </div>
          </CollapsibleSection>
        )}

        {examples.length > 0 && (
          <CollapsibleSection title="Examples" count={examples.length}>
            <div className="grid gap-2.5">
              {examples.map((ex, i) => (
                <ExampleBlock key={i} example={ex} index={i} />
              ))}
            </div>
          </CollapsibleSection>
        )}
      </div>

      {/* Bottom deck ledge visible while card sits tucked under the top card */}
      {!isActive && (
        <motion.div
          aria-hidden="true"
          style={peekOpacity ? { opacity: peekOpacity } : undefined}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-[22px] items-center justify-between gap-2 border-t border-line/80 bg-surface-2 px-3 text-[11px]"
        >
          <span className="truncate font-medium text-ink">
            {cardNumber !== undefined && (
              <span className="mr-1 font-mono text-[10px] text-muted">
                {String(cardNumber).padStart(2, "0")}.
              </span>
            )}
            {q.title}
          </span>
          <span
            className={`shrink-0 rounded-full px-1.5 py-0 text-[10px] font-medium leading-tight ${DIFFICULTY_BADGE[q.difficulty] || ""}`}
          >
            {q.difficulty}
          </span>
        </motion.div>
      )}
    </div>
  );
}
