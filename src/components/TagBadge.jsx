/**
 * Theme-consistent pill displaying a question tag.
 */
export function TagBadge({ tag }) {
  return (
    <span className="inline-flex items-center rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-muted">
      {tag}
    </span>
  );
}
