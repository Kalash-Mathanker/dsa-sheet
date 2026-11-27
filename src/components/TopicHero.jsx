import { TOPIC_META } from "../constants/topics";
import TopicIcon from "./TopicIcon";

/**
 * Compact header banner for the currently selected topic.
 */
export default function TopicHero({ topic, count, className = "" }) {
  const meta = TOPIC_META[topic];
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {meta?.icon && (
          <div
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-soft"
            aria-hidden="true"
          >
            <TopicIcon name={meta.icon} size={16} />
          </div>
        )}
        <h2 className="m-0 truncate text-base font-semibold tracking-tight">{topic}</h2>
      </div>
      <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted">
        {count}
        <span className="hidden sm:inline"> question{count === 1 ? "" : "s"}</span>
      </span>
    </div>
  );
}
