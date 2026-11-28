import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useTransform } from "motion/react";
import { CheckCircle2, ChevronLeft, ChevronRight, X } from "lucide-react";
import { TOPIC_META } from "../constants/topics";
import { useCardSwipe } from "../hooks/useCardSwipe";
import TopicIcon from "./TopicIcon";
import QuestionCard from "./QuestionCard";
import DeckBoundaryCard from "./DeckBoundaryCard";

/**
 * Renders a fixed stack slot (`prev`, `active`, `next1`, `next2`) with permanent MotionValue
 * bindings so `cardRef` and GPU transforms never detach or lose listeners across card transitions.
 */
function DeckCardLayer({
  cardRef,
  role,
  motionStyle,
  peekOpacity,
  entry,
  scrollRef,
  codeFullscreen,
  onToggleCodeFullscreen,
  isAdmin,
  onEdit,
  onDelete,
  badges,
  hasPrev,
  hasNext,
}) {
  const isActive = role === "active";

  return (
    <motion.div
      ref={isActive ? cardRef : undefined}
      aria-hidden={!isActive}
      style={motionStyle}
      className={[
        "absolute inset-x-0 top-0 bottom-7",
        isActive ? "pointer-events-auto" : "pointer-events-none",
      ].join(" ")}
    >
      {entry.kind === "boundary" ? (
        <DeckBoundaryCard
          key={entry.key}
          variant={entry.variant}
          topic={entry.topic}
          isActive={isActive}
          onRestart={entry.onRestart}
        />
      ) : (
        <QuestionCard
          key={entry.key}
          q={entry.q}
          cardNumber={entry.index + 1}
          scrollRef={scrollRef}
          isActive={isActive}
          peekOpacity={peekOpacity}
          codeFullscreen={codeFullscreen}
          onToggleCodeFullscreen={onToggleCodeFullscreen}
          isAdmin={isAdmin}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}

      {isActive && badges && (
        <>
          <motion.div
            aria-hidden="true"
            style={{ opacity: badges.up }}
            className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-easy bg-surface px-4 py-1.5 text-sm font-semibold text-easy shadow-lg">
              <CheckCircle2 size={16} aria-hidden="true" />
              Mark revised
            </span>
          </motion.div>

          <motion.div
            aria-hidden="true"
            style={{ opacity: badges.left }}
            className="pointer-events-none absolute top-4 right-4 z-30"
          >
            <span className="inline-flex items-center gap-1 rounded-full border border-accent bg-surface px-3.5 py-1 text-xs font-semibold text-accent shadow-lg">
              {hasNext ? "Next →" : "End of deck"}
            </span>
          </motion.div>

          <motion.div
            aria-hidden="true"
            style={{ opacity: badges.right }}
            className="pointer-events-none absolute top-4 left-4 z-30"
          >
            <span className="inline-flex items-center gap-1 rounded-full border border-accent bg-surface px-3.5 py-1 text-xs font-semibold text-accent shadow-lg">
              {hasPrev ? "← Prev" : "Start of deck"}
            </span>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}

/**
 * Physical stacked card deck experience powered by Motion spring physics and MotionValues.
 * Renders real question data & boundary cards behind the active card and transitions
 * them continuously upward into active focus as cards are swiped away.
 */
export default function QuestionDeck({
  items,
  curIdx,
  onClose,
  onStep,
  onMarkRevised,
  canPersistRevision = false,
  isAdmin = false,
  modalOpen = false,
  onEdit,
  onDelete,
}) {
  const cardRef = useRef(null);
  const scrollRef = useRef(null);
  const [codeFullscreen, setCodeFullscreen] = useState(false);
  const [revisionNotice, setRevisionNotice] = useState("");
  const [showingEnd, setShowingEnd] = useState(false);

  const q = curIdx >= 0 && curIdx < items.length ? items[curIdx] : null;
  const isOpen = Boolean(q);
  const total = items.length;
  const isEndCard = isOpen && showingEnd && curIdx === total - 1;
  const hasPrev = isEndCard || curIdx > 0;
  const hasNext = isOpen && total > 0;

  useEffect(() => {
    if (!isOpen) setShowingEnd(false);
  }, [isOpen]);

  useEffect(() => {
    setCodeFullscreen(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [q?.id, isEndCard]);

  // Prevent background sheet scroll while card revision deck is open.
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const commitMarkRevised = useCallback(
    async (targetQ, nextState, advanceAfter) => {
      if (!targetQ) return;
      const result = await onMarkRevised?.(targetQ.id, nextState);
      if (result && !result.ok) {
        setRevisionNotice("Could not save revision status to Firebase.");
      } else if (!canPersistRevision && nextState) {
        setRevisionNotice("Marked revised for this session (sign in as admin to sync to Firebase).");
      } else {
        setRevisionNotice("");
      }
      if (advanceAfter) {
        if (curIdx < total - 1) onStep(1);
        else setShowingEnd(true);
      }
    },
    [onMarkRevised, canPersistRevision, curIdx, total, onStep]
  );

  const handleRestart = useCallback(() => {
    setShowingEnd(false);
    if (curIdx > 0) onStep(-curIdx);
  }, [curIdx, onStep]);

  const handleSwipeLeft = useCallback(() => {
    if (isEndCard) {
      handleRestart();
    } else if (curIdx < total - 1) {
      onStep(1);
    } else {
      setShowingEnd(true);
    }
  }, [isEndCard, handleRestart, curIdx, total, onStep]);

  const handleSwipeRight = useCallback(() => {
    if (isEndCard) {
      setShowingEnd(false);
    } else if (curIdx > 0) {
      onStep(-1);
    }
  }, [isEndCard, curIdx, onStep]);

  const handleSwipeUp = useCallback(() => {
    if (isEndCard) {
      handleRestart();
      return;
    }
    if (!q) return;
    void commitMarkRevised(q, true, true);
  }, [isEndCard, handleRestart, q, commitMarkRevised]);

  const {
    dragX,
    dragY,
    rotate,
    cardOpacity,
    forwardProgress,
    prevRevealProgress,
    leftBadgeOpacity,
    rightBadgeOpacity,
    upBadgeOpacity,
    triggerSwipe,
  } = useCardSwipe({
    cardRef,
    scrollRef,
    itemKey: isEndCard ? "__deck_end__" : q?.id || null,
    enabled: isOpen && !codeFullscreen && !modalOpen,
    hasPrev,
    hasNext,
    onSwipeLeft: handleSwipeLeft,
    onSwipeRight: handleSwipeRight,
    onSwipeUp: handleSwipeUp,
  });

  // Continuous GPU MotionValue transforms for background stack cards.
  const zeroMv = useMotionValue(0);
  const oneMv = useMotionValue(1);

  const next1Y = useTransform(forwardProgress, [0, 1], [18, 0]);
  const next1Scale = useTransform(forwardProgress, [0, 1], [0.97, 1]);
  const next1Opacity = useTransform(forwardProgress, [0, 1], [0.94, 1]);
  const next1PeekOpacity = useTransform(forwardProgress, [0, 0.55], [1, 0]);

  const next2Y = useTransform(forwardProgress, [0, 1], [26, 18]);
  const next2Scale = useTransform(forwardProgress, [0, 1], [0.94, 0.97]);
  const next2Opacity = useTransform(forwardProgress, [0, 1], [0.84, 0.94]);

  const prevY = useTransform(prevRevealProgress, [0, 1], [18, 0]);
  const prevScale = useTransform(prevRevealProgress, [0, 1], [0.96, 1]);
  const prevOpacity = useTransform(dragX, [0, 18, 120], [0, 0.96, 1]);
  const prevPeekOpacity = useTransform(prevRevealProgress, [0, 0.45], [1, 0]);

  useEffect(() => {
    if (!isOpen || modalOpen) return;
    const onKeyDown = (e) => {
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        if (codeFullscreen) setCodeFullscreen(false);
        else onClose();
        return;
      }

      if (codeFullscreen) return;

      if (e.key === "ArrowLeft" && hasPrev) {
        e.preventDefault();
        triggerSwipe("right");
      } else if (e.key === "ArrowRight" && hasNext) {
        e.preventDefault();
        triggerSwipe("left");
      } else if (e.key === "ArrowUp" || e.code === "Space") {
        e.preventDefault();
        triggerSwipe("up");
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, modalOpen, codeFullscreen, hasPrev, hasNext, triggerSwipe, onClose]);

  const deckWindow = useMemo(() => {
    if (curIdx < 0 || curIdx >= items.length) return [];
    const activeQ = items[curIdx];
    const topic = activeQ?.topic;
    const list = [];

    if (isEndCard) {
      if (items.length > 2) {
        list.push({
          key: items[1].id,
          role: "next2",
          kind: "question",
          q: items[1],
          index: 1,
        });
      }
      if (items.length > 1) {
        list.push({
          key: items[0].id,
          role: "next1",
          kind: "question",
          q: items[0],
          index: 0,
        });
      }
      list.push({
        key: activeQ.id,
        role: "prev",
        kind: "question",
        q: activeQ,
        index: curIdx,
      });
      list.push({
        key: "__deck_end__",
        role: "active",
        kind: "boundary",
        variant: "end",
        topic,
        onRestart: handleRestart,
      });
      return list;
    }

    // Slot +2 (or End boundary after second-to-last card)
    if (curIdx + 2 < items.length) {
      list.push({
        key: items[curIdx + 2].id,
        role: "next2",
        kind: "question",
        q: items[curIdx + 2],
        index: curIdx + 2,
      });
    } else if (curIdx + 1 < items.length) {
      list.push({
        key: "__deck_end__",
        role: "next2",
        kind: "boundary",
        variant: "end",
        topic,
        onRestart: handleRestart,
      });
    }

    // Slot +1 (Next question, or End boundary on the last question)
    if (curIdx + 1 < items.length) {
      list.push({
        key: items[curIdx + 1].id,
        role: "next1",
        kind: "question",
        q: items[curIdx + 1],
        index: curIdx + 1,
      });
    } else {
      list.push({
        key: "__deck_end__",
        role: "next1",
        kind: "boundary",
        variant: "end",
        topic,
        onRestart: handleRestart,
      });
    }

    // Slot -1 (Previous question or Start boundary card, revealed smoothly on right drag)
    if (curIdx - 1 >= 0) {
      list.push({
        key: items[curIdx - 1].id,
        role: "prev",
        kind: "question",
        q: items[curIdx - 1],
        index: curIdx - 1,
      });
    } else {
      list.push({
        key: "__deck_start__",
        role: "prev",
        kind: "boundary",
        variant: "start",
        topic,
      });
    }

    // Active Slot 0
    list.push({
      key: activeQ.id,
      role: "active",
      kind: "question",
      q: activeQ,
      index: curIdx,
    });

    return list;
  }, [items, curIdx, isEndCard, handleRestart]);

  if (!q) return null;

  const meta = TOPIC_META[q.topic];
  const progressPct = isEndCard ? 100 : total > 0 ? ((curIdx + 1) / total) * 100 : 0;
  const prevTitleText = isEndCard
    ? `Back to ${q.title} (←)`
    : hasPrev
      ? `Previous: ${items[curIdx - 1].title} (←)`
      : "At beginning of deck";
  const nextTitleText = isEndCard
    ? "Start from card 1 (→)"
    : curIdx + 1 < total
      ? `Next: ${items[curIdx + 1].title} (→)`
      : "Finish deck (→)";

  const styleForRole = {
    active: {
      x: dragX,
      y: dragY,
      rotate,
      opacity: cardOpacity,
      scale: oneMv,
      originX: 0.5,
      originY: 0.85,
      zIndex: 30,
    },
    prev: {
      x: zeroMv,
      y: prevY,
      rotate: zeroMv,
      scale: prevScale,
      opacity: prevOpacity,
      originX: 0.5,
      originY: 1,
      zIndex: 25,
    },
    next1: {
      x: zeroMv,
      y: next1Y,
      rotate: zeroMv,
      scale: next1Scale,
      opacity: next1Opacity,
      originX: 0.5,
      originY: 1,
      zIndex: 20,
    },
    next2: {
      x: zeroMv,
      y: next2Y,
      rotate: zeroMv,
      scale: next2Scale,
      opacity: next2Opacity,
      originX: 0.5,
      originY: 1,
      zIndex: 10,
    },
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Question revision deck"
      className="fixed inset-0 z-30 flex flex-col overflow-x-hidden bg-canvas"
    >
      {/* REVISION HEADER */}
      <header className="mx-auto flex w-full max-w-[1040px] shrink-0 items-center justify-between gap-2 px-3 pt-1.5 pb-1 sm:px-6 sm:pt-2.5 sm:pb-1.5">
        <div className="flex min-w-0 items-center gap-2">
          {meta?.icon && (
            <div
              className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent-soft text-accent sm:h-7 sm:w-7 sm:rounded-lg"
              aria-hidden="true"
            >
              <TopicIcon name={meta.icon} size={13} />
            </div>
          )}
          <h1 className="m-0 truncate text-sm font-semibold tracking-tight text-ink sm:text-base">
            {q.topic || "Revision"}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            data-deck-count="true"
            className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted"
          >
            {isEndCard ? "Done" : `${curIdx + 1}/${total}`}
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close revision deck"
            title="Close (Esc)"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-ink sm:h-8 sm:px-3"
          >
            <X size={14} aria-hidden="true" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </header>

      {revisionNotice && (
        <div className="mx-auto flex max-w-[780px] shrink-0 items-center gap-2 px-3 pb-1 text-center text-[11px] text-muted">
          <span>{revisionNotice}</span>
          <button
            type="button"
            onClick={() => setRevisionNotice("")}
            className="cursor-pointer border-0 bg-transparent p-0 text-[11px] font-medium text-accent underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* MIDDLE STAGE: OUTSIDE DESKTOP ARROWS + CENTERED PHYSICAL DECK */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1040px] flex-1 items-center justify-center gap-3 px-2 py-0 sm:px-5 lg:gap-5">
        {/* Desktop Left Arrow (outside card) */}
        <div className="hidden shrink-0 items-center md:flex">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={(e) => {
              e.currentTarget.blur();
              triggerSwipe("right");
            }}
            aria-label="Previous question"
            title={prevTitleText}
            className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm transition-all duration-150 hover:enabled:scale-105 hover:enabled:border-accent hover:enabled:text-accent active:enabled:scale-95 disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        </div>

        {/* Physical Card Stack Window */}
        <div className="relative h-full max-h-[920px] w-full max-w-[780px] flex-1">
          {deckWindow.map((entry) => (
            <DeckCardLayer
              key={`slot-${entry.role}`}
              cardRef={cardRef}
              role={entry.role}
              motionStyle={styleForRole[entry.role]}
              peekOpacity={
                entry.role === "next1"
                  ? next1PeekOpacity
                  : entry.role === "prev"
                    ? prevPeekOpacity
                    : undefined
              }
              entry={entry}
              scrollRef={scrollRef}
              codeFullscreen={codeFullscreen}
              onToggleCodeFullscreen={setCodeFullscreen}
              isAdmin={isAdmin}
              onEdit={onEdit}
              onDelete={onDelete}
              hasPrev={hasPrev}
              hasNext={hasNext}
              badges={{
                left: leftBadgeOpacity,
                right: rightBadgeOpacity,
                up: upBadgeOpacity,
              }}
            />
          ))}
        </div>

        {/* Desktop Right Arrow (outside card) */}
        <div className="hidden shrink-0 items-center md:flex">
          <button
            type="button"
            disabled={!hasNext}
            onClick={(e) => {
              e.currentTarget.blur();
              triggerSwipe("left");
            }}
            aria-label="Next question"
            title={nextTitleText}
            className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm transition-all duration-150 hover:enabled:scale-105 hover:enabled:border-accent hover:enabled:text-accent active:enabled:scale-95 disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* RAZOR-SLIM BOTTOM PROGRESS STRIP */}
      <footer className="mx-auto flex w-full max-w-[780px] shrink-0 items-center gap-3 px-3 pt-0.5 pb-1.5 text-[11px] text-muted sm:px-5 sm:pb-2">
        <div
          className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={curIdx + 1}
          aria-valuemin={1}
          aria-valuemax={total}
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-200 motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="hidden shrink-0 md:inline">← → · Space/↑ · Esc</span>
      </footer>
    </div>
  );
}
