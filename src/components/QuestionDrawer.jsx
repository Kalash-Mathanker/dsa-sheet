import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Sparkles, X } from "lucide-react";
import { BTN, BTN_DANGER, DIFFICULTY_BADGE } from "../constants/ui";
import { TagBadge } from "./TagBadge";
import ExampleBlock from "./ExampleBlock";
import CodeViewer from "./CodeViewer";

const Bullets = ({ title, items }) =>
  items && items.length ? (
    <div className="mt-4">
      <h3 className="m-0 mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <ul className="m-0 list-disc space-y-1 pl-5 text-sm">
        {items.map((t, i) => <li key={i}>{t}</li>)}
      </ul>
    </div>
  ) : null;

function CollapsibleSection({ title, count, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3 rounded-xl border border-line bg-surface">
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

function DrawerBody({
  q,
  onClose,
  prevTitle,
  nextTitle,
  onPrev,
  onNext,
  codeFullscreen,
  onToggleCodeFullscreen,
  isAdmin,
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
    <>
      {(prevTitle || nextTitle) && (
        <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-surface/95 px-4 pt-3 pb-2.5 backdrop-blur sm:-mx-6 sm:px-6">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={!prevTitle}
              title={prevTitle || undefined}
              className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-line bg-canvas px-2.5 py-1.5 text-left transition-colors hover:enabled:border-accent disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft size={15} className="shrink-0 text-muted" aria-hidden="true" />
              <span className="grid min-w-0 flex-1">
                <small className="text-[11px] leading-tight text-muted">Prev</small>
                <span className="truncate text-xs font-medium sm:text-sm">{prevTitle || "Start"}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!nextTitle}
              title={nextTitle || undefined}
              className="flex min-w-0 cursor-pointer items-center justify-between gap-1.5 rounded-[10px] border border-line bg-canvas px-2.5 py-1.5 text-right transition-colors hover:enabled:border-accent disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="grid min-w-0 flex-1">
                <small className="text-[11px] leading-tight text-muted">Next</small>
                <span className="truncate text-xs font-medium sm:text-sm">{nextTitle || "End"}</span>
              </span>
              <ChevronRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Compact question header */}
      <div className={`${prevTitle || nextTitle ? "mt-3.5" : "mt-4"} flex items-center gap-2`}>
        <h2 className="m-0 text-lg font-semibold tracking-tight sm:text-xl">{q.title}</h2>
        {safeLink && (
          <a
            href={q.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open problem"
            title="Open problem"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-accent"
          >
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${DIFFICULTY_BADGE[q.difficulty] || ""}`}>
          {q.difficulty}
        </span>
        {(q.time || q.space) && (
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs text-muted">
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

      {/* Code & Solutions FIRST */}
      <div className="mt-3.5">
        {s ? (
          <>
            <div className="mb-2 flex flex-wrap gap-1.5" role="tablist" aria-label="Approaches">
              {sols.map((v, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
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
              fullscreen={codeFullscreen}
              onToggleFullscreen={onToggleCodeFullscreen}
            />

            {tabApproach && (
              <div className="mt-3 space-y-2 rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm leading-relaxed">
                <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-muted">Approach</h3>
                {tabApproach.split(/\n\n+/).map((p, i) => <p key={i} className="m-0">{p}</p>)}
              </div>
            )}
          </>
        ) : (
          <>
            {q.approach && (
              <div className="space-y-2 rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm leading-relaxed">
                <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-muted">Approach</h3>
                {q.approach.split(/\n\n+/).map((p, i) => <p key={i} className="m-0">{p}</p>)}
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

      {/* Supporting notes & reference below code */}
      <Bullets title="Edge cases and mistakes" items={q.pitfalls} />
      <Bullets title="Follow-ups" items={q.followUps} />

      {q.statement && (
        <CollapsibleSection title="Problem statement">
          <div className="space-y-2.5 text-sm leading-relaxed">
            {q.statement.split(/\n\n+/).map((p, i) => <p key={i} className="m-0">{p}</p>)}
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

      {isAdmin && (
        <div className="mt-6 flex justify-start gap-2.5">
          <button type="button" className={BTN} onClick={() => onEdit(q)}>Edit</button>
          <button type="button" className={BTN_DANGER} onClick={() => onDelete(q.id)}>Delete</button>
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent px-2 py-1 text-xs text-muted opacity-55 transition-opacity hover:text-ink hover:opacity-100"
        >
          <X size={12} aria-hidden="true" /> Close
        </button>
      </div>
    </>
  );
}

function hasHorizontalScrollAncestor(target, root) {
  let el = target instanceof Element ? target : null;
  while (el && el !== root) {
    if (el.scrollWidth > el.clientWidth + 2) {
      const ov = getComputedStyle(el).overflowX;
      if (ov === "auto" || ov === "scroll") return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Slide-over revision drawer prioritizing sticky Next/Prev, crux, and code above supporting details.
 */
export default function QuestionDrawer({ q, onClose, prevTitle, nextTitle, onPrev, onNext, ...rest }) {
  const asideRef = useRef(null);
  const swipeRef = useRef(null);
  const [dragX, setDragX] = useState(0);
  const [codeFullscreen, setCodeFullscreen] = useState(false);

  useEffect(() => {
    setDragX(0);
    setCodeFullscreen(false);
    swipeRef.current = null;
  }, [q]);

  useEffect(() => {
    if (!q) return;
    const h = (e) => {
      if (e.key === "Escape") {
        if (codeFullscreen) setCodeFullscreen(false);
        else onClose();
      } else if (!codeFullscreen && e.key === "ArrowLeft" && prevTitle) {
        onPrev();
      } else if (!codeFullscreen && e.key === "ArrowRight" && nextTitle) {
        onNext();
      }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [q, codeFullscreen, onClose, prevTitle, nextTitle, onPrev, onNext]);

  const onTouchStart = (e) => {
    if (!q || codeFullscreen || e.touches.length !== 1) return;
    const t = e.touches[0];
    // Preserve native browser edge-back swipe on the left edge and inner horizontal scrollables.
    if (t.clientX < 28 || hasHorizontalScrollAncestor(e.target, asideRef.current)) {
      swipeRef.current = null;
      return;
    }
    swipeRef.current = { x: t.clientX, y: t.clientY, time: Date.now(), locked: null };
  };

  const onTouchMove = (e) => {
    const s = swipeRef.current;
    if (!s || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;

    if (s.locked === null) {
      if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
      s.locked = dx > 14 && dx > Math.abs(dy) * 1.4 ? "swipe" : "scroll";
    }

    if (s.locked === "swipe") {
      setDragX(Math.max(0, dx));
    }
  };

  const finishSwipe = () => {
    const s = swipeRef.current;
    if (s?.locked === "swipe") {
      const elapsed = Math.max(1, Date.now() - s.time);
      const velocity = dragX / elapsed;
      if (dragX > 90 || (dragX > 45 && velocity > 0.45)) {
        onClose();
      }
    }
    swipeRef.current = null;
    setDragX(0);
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-20 bg-black/40 ${q ? "block" : "hidden"}`}
        style={dragX > 0 ? { opacity: Math.max(0.15, 1 - dragX / 360) } : undefined}
        onClick={onClose}
      />
      <aside
        ref={asideRef}
        aria-label="Question details"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={finishSwipe}
        onTouchCancel={finishSwipe}
        style={dragX > 0 ? { transform: `translateX(${dragX}px)`, transition: "none" } : undefined}
        className={[
          "fixed top-0 right-0 bottom-0 z-30 w-full max-w-[660px] overflow-auto overscroll-contain border-l border-line bg-surface px-4 pb-10 transition-transform duration-200 sm:px-6 motion-reduce:transition-none",
          q ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        {q && (
          <DrawerBody
            key={q.id}
            q={q}
            onClose={onClose}
            prevTitle={prevTitle}
            nextTitle={nextTitle}
            onPrev={onPrev}
            onNext={onNext}
            codeFullscreen={codeFullscreen}
            onToggleCodeFullscreen={setCodeFullscreen}
            {...rest}
          />
        )}
      </aside>
    </>
  );
}
