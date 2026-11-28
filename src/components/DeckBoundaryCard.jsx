import { Award, Compass, RotateCcw } from "lucide-react";

/**
 * Intentional deck boundary card displayed behind the first ("start") or last ("end") question.
 */
export default function DeckBoundaryCard({ variant = "end", topic, isActive = false, onRestart }) {
  const isStart = variant === "start";
  const Icon = isStart ? Compass : Award;

  return (
    <div className="relative flex h-full min-h-0 flex-col justify-between overflow-hidden rounded-2xl border border-dashed border-line bg-surface shadow-lg">
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <div
          className={[
            "mb-3 grid h-12 w-12 place-items-center rounded-2xl border",
            isStart
              ? "border-accent/35 bg-accent-soft text-accent"
              : "border-easy/35 bg-easy-bg text-easy",
          ].join(" ")}
          aria-hidden="true"
        >
          <Icon size={22} />
        </div>

        <h2 className="m-0 text-xl font-semibold tracking-tight text-ink">
          {isStart ? "You're at the beginning" : "All questions reviewed"}
        </h2>

        <p className="mt-2 mb-0 max-w-[320px] text-sm leading-relaxed text-muted">
          {isStart
            ? `This is the first question${topic ? ` in ${topic}` : ""}. Swipe left or tap next to keep going.`
            : `You've reached the end${topic ? ` of ${topic}` : ""}. Swipe right to go back, or swipe left to start from card 1.`}
        </p>

        {!isStart && isActive && onRestart && (
          <button
            type="button"
            onClick={onRestart}
            className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-canvas px-4 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Restart deck
          </button>
        )}
      </div>

      {/* Bottom peek strip visible when stacked underneath the last card */}
      {!isActive && (
        <div className="flex h-[22px] shrink-0 items-center justify-between gap-2 border-t border-line/70 bg-surface-2/80 px-3 text-[11px] text-muted">
          <span className="truncate font-medium">
            {isStart ? "Start of deck" : "End of deck · All questions reviewed"}
          </span>
          <span className={isStart ? "text-accent" : "text-easy"}>
            {isStart ? "First card" : "Complete"}
          </span>
        </div>
      )}
    </div>
  );
}
