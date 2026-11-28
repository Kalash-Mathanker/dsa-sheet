import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import {
  COLOR_PALETTES,
  FONT_STYLES,
  THEME_MODES,
  THEME_PRESETS,
} from "../constants/settings";
import { TOPICS } from "../constants/topics";
import { compareByLearningPath } from "../constants/questions";
import { BTN, BTN_DANGER, BTN_PRIMARY, DIFFICULTY_BADGE, FIELD_CLS } from "../constants/ui";
import { TagBadge } from "./TagBadge";

const MODE_ICONS = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

/**
 * Full-page settings view for question ordering & topic rearrangement, themes, fonts, and admin tools.
 */
export default function SettingsPage({
  settings,
  onApplyPreset,
  onUpdate,
  onReset,
  onBack,
  sortMode = "path",
  onChangeSortMode,
  questions = [],
  activeTopic,
  onSaveTopicOrder,
  onClearQuestionsCache,
  onClearAllCache,
  isAdmin,
  questionCount,
  onSeed,
  onDeleteAll,
}) {
  const [busyAction, setBusyAction] = useState(null); // null | "seed" | "delete" | "qcache" | "allcache" | "reorder"
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [cacheNotice, setCacheNotice] = useState({ type: "", text: "" });
  const [orderNotice, setOrderNotice] = useState({ type: "", text: "" });
  const [orderTopic, setOrderTopic] = useState(() => activeTopic || TOPICS[0]);
  const [arrangeOpen, setArrangeOpen] = useState(false);

  const countsByTopic = useMemo(() => {
    const map = {};
    for (const q of questions) map[q.topic] = (map[q.topic] || 0) + 1;
    return map;
  }, [questions]);

  const topicOrderedItems = useMemo(
    () => questions.filter((q) => q.topic === orderTopic).sort(compareByLearningPath),
    [questions, orderTopic]
  );

  const [draftIds, setDraftIds] = useState([]);

  useEffect(() => {
    setDraftIds(topicOrderedItems.map((q) => q.id));
    setOrderNotice({ type: "", text: "" });
  }, [orderTopic, topicOrderedItems]);

  const draftItems = useMemo(() => {
    const byId = new Map(topicOrderedItems.map((q) => [q.id, q]));
    return draftIds.map((id) => byId.get(id)).filter(Boolean);
  }, [topicOrderedItems, draftIds]);

  const isOrderDirty =
    draftIds.length === topicOrderedItems.length &&
    draftIds.some((id, i) => id !== topicOrderedItems[i]?.id);

  const moveDraftItem = (idx, delta) => {
    setDraftIds((prev) => {
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
    setOrderNotice({ type: "", text: "" });
  };

  const handleSaveOrder = async () => {
    if (!draftIds.length || !onSaveTopicOrder) return;
    setBusyAction("reorder");
    setOrderNotice({ type: "", text: "" });
    try {
      await onSaveTopicOrder(draftIds);
      setOrderNotice({ type: "ok", text: `Saved learning path order for ${orderTopic}.` });
    } catch (e) {
      setOrderNotice({
        type: "err",
        text: e?.code === "permission-denied"
          ? "Could not save order. Make sure you are signed in as the admin."
          : `Could not save order: ${e?.message || "Unknown error"}`,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearQuestionsCache = async () => {
    setBusyAction("qcache");
    setCacheNotice({ type: "", text: "" });
    try {
      const data = await onClearQuestionsCache();
      setCacheNotice({
        type: data ? "ok" : "err",
        text: data
          ? `Questions cache cleared and refreshed (${data.length} loaded).`
          : "Cleared questions cache, but could not refresh from Firebase.",
      });
    } catch (e) {
      setCacheNotice({ type: "err", text: `Failed to clear cache: ${e?.message || "Unknown error"}` });
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearAllCache = async () => {
    if (!window.confirm("Clear all local cache (questions cache, saved theme, and active topic)?")) {
      return;
    }
    setBusyAction("allcache");
    setCacheNotice({ type: "", text: "" });
    try {
      await onClearAllCache();
      setCacheNotice({ type: "ok", text: "All local cache cleared and questions refreshed." });
    } catch (e) {
      setCacheNotice({ type: "err", text: `Failed to clear all cache: ${e?.message || "Unknown error"}` });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSeed = async () => {
    if (
      questionCount > 0 &&
      !window.confirm(`Firebase already has ${questionCount} question(s). Import sample questions anyway?`)
    ) {
      return;
    }
    setBusyAction("seed");
    setConfirmDelete(false);
    setNotice({ type: "", text: "" });
    try {
      const added = await onSeed();
      setNotice({ type: "ok", text: `Imported ${added} sample questions into Firebase.` });
    } catch (e) {
      setNotice({
        type: "err",
        text: e?.code === "permission-denied"
          ? "Seed failed. Check that your Firestore rules allow your admin email."
          : `Seed failed: ${e?.message || "Unknown error"}`,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteAll = async () => {
    setBusyAction("delete");
    setNotice({ type: "", text: "" });
    try {
      const removed = await onDeleteAll();
      setConfirmDelete(false);
      setNotice({ type: "ok", text: `Deleted ${removed} question(s) from Firebase.` });
    } catch (e) {
      setNotice({
        type: "err",
        text: e?.code === "permission-denied"
          ? "Delete failed. Make sure you are signed in as the admin."
          : `Delete failed: ${e?.message || "Unknown error"}`,
      });
    } finally {
      setBusyAction(null);
    }
  };
  return (
    <main className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className={BTN} onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" /> Back to sheet
        </button>
        <button type="button" className={BTN} onClick={onReset}>
          <RotateCcw size={14} aria-hidden="true" /> Reset defaults
        </button>
      </div>

      {/* Question Order & Topic Learning Path Rearrangement (Top) */}
      <section className="rounded-[14px] border border-line bg-surface p-5">
        <h2 className="m-0 text-base font-semibold">Question Order</h2>
        <p className="mt-0.5 mb-3.5 text-sm text-muted">
          Choose how questions are ordered inside each topic across the sheet and swipe deck.
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[
            {
              id: "path",
              label: "Learning path",
              hint: "Follow your custom concept-building order (or oldest first).",
            },
            {
              id: "difficulty",
              label: "Difficulty",
              hint: "Group Easy → Medium → Hard alphabetically.",
            },
          ].map((opt) => {
            const active = sortMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeSortMode?.(opt.id)}
                className={[
                  "flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors",
                  active
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-canvas hover:border-accent",
                ].join(" ")}
              >
                <span className="grid min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                    {opt.label}
                    {active && <Check size={14} className="shrink-0 text-accent" aria-hidden="true" />}
                  </span>
                  <span className="mt-0.5 text-xs text-muted">{opt.hint}</span>
                </span>
              </button>
            );
          })}
        </div>

        {isAdmin && (
          <div className="mt-4 rounded-xl border border-line bg-canvas/70">
            <button
              type="button"
              aria-expanded={arrangeOpen}
              onClick={() => setArrangeOpen((p) => !p)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 border-0 bg-transparent px-3.5 py-2.5 text-left"
            >
              <div className="min-w-0">
                <h3 className="m-0 text-sm font-semibold text-ink">Rearrange Topic Questions</h3>
                <p className="mt-0.5 mb-0 text-xs text-muted">
                  Set the learning path order for any topic.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted sm:inline-block">
                  {orderTopic} ({countsByTopic[orderTopic] || 0})
                </span>
                <ChevronDown
                  size={15}
                  className={`text-muted transition-transform duration-150 ${arrangeOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </div>
            </button>

            {arrangeOpen && (
              <div className="border-t border-line px-3.5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted">
                    New questions automatically append to the end.
                  </span>
                  <select
                    aria-label="Topic to rearrange"
                    value={orderTopic}
                    onChange={(e) => setOrderTopic(e.target.value)}
                    className={`${FIELD_CLS} w-full sm:w-auto sm:min-w-[220px]`}
                  >
                    {TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t} ({countsByTopic[t] || 0})
                      </option>
                    ))}
                  </select>
                </div>

                {draftItems.length === 0 ? (
                  <p className="mt-3 mb-0 rounded-xl border border-dashed border-line bg-surface px-4 py-4 text-center text-xs text-muted">
                    No questions in {orderTopic} yet.
                  </p>
                ) : (
                  <>
                    <div className="mt-3 grid max-h-[340px] gap-1.5 overflow-y-auto pr-0.5">
                      {draftItems.map((q, idx) => (
                        <div
                          key={q.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="shrink-0 text-xs font-medium tabular-nums text-muted">
                              {String(idx + 1).padStart(2, "0")}.
                            </span>
                            <span className="truncate text-sm font-medium text-ink">{q.title}</span>
                            <span
                              className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium sm:inline-block ${DIFFICULTY_BADGE[q.difficulty] || ""}`}
                            >
                              {q.difficulty}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0 || busyAction === "reorder"}
                              onClick={() => moveDraftItem(idx, -1)}
                              aria-label={`Move ${q.title} up`}
                              title="Move up"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-canvas text-ink transition-colors hover:enabled:border-accent hover:enabled:text-accent disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <ArrowUp size={13} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftItems.length - 1 || busyAction === "reorder"}
                              onClick={() => moveDraftItem(idx, 1)}
                              aria-label={`Move ${q.title} down`}
                              title="Move down"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-line bg-canvas text-ink transition-colors hover:enabled:border-accent hover:enabled:text-accent disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <ArrowDown size={13} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {draftItems.length > 1 && (
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={!isOrderDirty || busyAction === "reorder"}
                          onClick={() => setDraftIds(topicOrderedItems.map((q) => q.id))}
                          className={BTN}
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          disabled={!isOrderDirty || busyAction === "reorder"}
                          onClick={handleSaveOrder}
                          className={BTN_PRIMARY}
                        >
                          <Check size={14} aria-hidden="true" />
                          {busyAction === "reorder" ? "Saving…" : "Save order"}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {orderNotice.text && (
                  <p className={`mt-2.5 mb-0 text-xs ${orderNotice.type === "err" ? "text-hard" : "text-accent"}`}>
                    {orderNotice.text}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 6 Curated Theme Presets */}
      <section className="rounded-[14px] border border-line bg-surface p-5">
        <h2 className="m-0 text-base font-semibold">Theme Presets</h2>
        <p className="mt-0.5 mb-3.5 text-sm text-muted">
          One-click themes combining palette, surface contrast, and paired typography.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_PRESETS.map((p) => {
            const c = p.tokens || p.preview;
            const active = settings.preset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => onApplyPreset(p.id)}
                className={[
                  "grid cursor-pointer gap-2.5 rounded-xl border p-3 text-left transition-colors",
                  active
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-canvas hover:border-accent",
                ].join(" ")}
              >
                <div
                  className="grid gap-1.5 rounded-lg border p-2.5"
                  style={{ backgroundColor: c.canvas, borderColor: c.line }}
                  aria-hidden="true"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="h-2 w-12 rounded-full"
                      style={{ backgroundColor: c.ink, opacity: 0.85 }}
                    />
                    <span
                      className="h-2 w-5 rounded-full"
                      style={{ backgroundColor: c.accent }}
                    />
                  </div>
                  <div
                    className="grid gap-1 rounded-md border p-2"
                    style={{ backgroundColor: c.surface, borderColor: c.line }}
                  >
                    <span
                      className="h-1.5 w-16 rounded-full"
                      style={{ backgroundColor: c.ink, opacity: 0.7 }}
                    />
                    <span
                      className="h-1.5 w-10 rounded-full"
                      style={{ backgroundColor: c.accent, opacity: 0.85 }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{p.label}</div>
                    <div className="text-xs text-muted">{p.category}</div>
                  </div>
                  {active && <Check size={15} className="shrink-0 text-accent" aria-hidden="true" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Appearance Mode */}
      <section className="rounded-[14px] border border-line bg-surface p-5">
        <h2 className="m-0 text-base font-semibold">Appearance</h2>
        <p className="mt-0.5 mb-3.5 text-sm text-muted">
          Override light or dark mode for the Clean Sheet base theme.
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {THEME_MODES.map((m) => {
            const Icon = MODE_ICONS[m.id];
            const active = settings.mode === m.id && settings.preset === "clean-sheet";
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdate("mode", m.id)}
                className={[
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors",
                  active
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-canvas hover:border-accent",
                ].join(" ")}
              >
                <Icon
                  size={17}
                  className={active ? "mt-0.5 shrink-0 text-accent" : "mt-0.5 shrink-0 text-muted"}
                  aria-hidden="true"
                />
                <span className="grid min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                    {m.label}
                    {active && <Check size={14} className="text-accent" aria-hidden="true" />}
                  </span>
                  <span className="mt-0.5 text-xs text-muted">{m.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Accent Palette */}
      <section className="rounded-[14px] border border-line bg-surface p-5">
        <h2 className="m-0 text-base font-semibold">Accent Color</h2>
        <p className="mt-0.5 mb-3.5 text-sm text-muted">
          Pick a custom accent color for the Clean Sheet base theme.
        </p>
        <div className="flex flex-wrap gap-2.5">
          {COLOR_PALETTES.map((p) => {
            const active = settings.palette === p.id && settings.preset === "clean-sheet";
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdate("palette", p.id)}
                className={[
                  "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line bg-canvas text-ink hover:border-accent",
                ].join(" ")}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: p.swatch }}
                  aria-hidden="true"
                />
                <span>{p.label}</span>
                {active && <Check size={14} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Font Style */}
      <section className="rounded-[14px] border border-line bg-surface p-5">
        <h2 className="m-0 text-base font-semibold">Font Style</h2>
        <p className="mt-0.5 mb-3.5 text-sm text-muted">
          Mix any font with any preset. Code blocks stay monospace.
        </p>
        <div className="grid gap-2.5">
          {FONT_STYLES.map((f) => {
            const active = settings.font === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdate("font", f.id)}
                className={[
                  "grid cursor-pointer gap-1 rounded-xl border p-3.5 text-left transition-colors",
                  active
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-canvas hover:border-accent",
                ].join(" ")}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {f.label}
                    <span className="ml-2 text-xs font-normal text-muted">{f.category}</span>
                  </span>
                  {active && <Check size={15} className="shrink-0 text-accent" aria-hidden="true" />}
                </span>
                <span className="text-sm text-muted" style={{ fontFamily: f.stack }}>
                  {f.sample}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Preview */}
      <section className="rounded-[14px] border border-line bg-surface p-5">
        <h2 className="mt-0 mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Live Preview
        </h2>
        <div className="grid gap-3 rounded-xl border border-line bg-canvas p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <span className="text-xs font-medium tabular-nums text-muted">01.</span>
              <span className="text-base font-semibold tracking-tight [font-family:var(--font-heading)]">
                Two Sum
              </span>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${DIFFICULTY_BADGE.Easy}`}>
              Easy
            </span>
          </div>
          <p className="m-0 rounded-r-lg border-l-[3px] border-accent bg-surface px-3 py-2 text-sm text-muted">
            Trade space for time with a hash map so each complement lookup takes O(1).
          </p>
          <div className="overflow-hidden rounded-lg border border-[color:var(--code-line)] bg-code-bg text-code-ink">
            <div className="border-b border-[color:var(--code-line)] bg-[color:var(--code-bar)] px-3 py-1.5 font-mono text-xs opacity-75">
              javascript
            </div>
            <pre className="m-0 overflow-x-auto px-3 py-2.5 font-mono text-xs leading-relaxed">
              <code>
                <span className="k">const</span> need = target - nums[i];{"\n"}
                <span className="k">if</span> (seen.has(need)) <span className="k">return</span> [seen.get(need), i];
              </code>
            </pre>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5">
            <TagBadge tag="hash-map" />
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <span className="rounded-md bg-surface-2 px-2 py-0.5">
                Time <span className="font-mono font-medium text-ink">O(n)</span>
              </span>
              <span className="rounded-md bg-surface-2 px-2 py-0.5">
                Space <span className="font-mono font-medium text-ink">O(n)</span>
              </span>
            </div>
          </div>
        </div>
      </section>
      {/* Cache & Storage (All users) */}
      <section className="rounded-[14px] border border-line bg-surface p-5">
        <h2 className="m-0 text-base font-semibold">Cache &amp; Storage</h2>
        <p className="mt-0.5 mb-3.5 text-sm text-muted">
          Questions are cached locally for 1 hour to reduce Firebase reads.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className={BTN}
            disabled={busyAction !== null}
            onClick={handleClearQuestionsCache}
          >
            <RefreshCw size={15} aria-hidden="true" />
            {busyAction === "qcache" ? "Refreshing…" : "Clear questions cache"}
          </button>

          <button
            type="button"
            className={BTN_DANGER}
            disabled={busyAction !== null}
            onClick={handleClearAllCache}
          >
            <Trash2 size={15} aria-hidden="true" />
            {busyAction === "allcache" ? "Clearing…" : "Clear all cache"}
          </button>
        </div>

        {cacheNotice.text && (
          <p className={`mt-3 mb-0 text-sm ${cacheNotice.type === "err" ? "text-hard" : "text-accent"}`}>
            {cacheNotice.text}
          </p>
        )}
      </section>

      {/* Firebase Data (Admin only) */}
      {isAdmin && (
        <section className="rounded-[14px] border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="m-0 text-base font-semibold">Firebase Data</h2>
              <p className="mt-0.5 mb-0 text-sm text-muted">
                Manage questions stored in Firestore ({questionCount} currently saved).
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              className={BTN}
              disabled={busyAction !== null}
              onClick={handleSeed}
            >
              <Upload size={15} aria-hidden="true" />
              {busyAction === "seed" ? "Seeding…" : "Seed sample questions"}
            </button>

            <button
              type="button"
              className={BTN_DANGER}
              disabled={busyAction !== null || questionCount === 0}
              onClick={() => {
                setConfirmDelete(true);
                setNotice({ type: "", text: "" });
              }}
            >
              <Trash2 size={15} aria-hidden="true" />
              Delete all
            </button>
          </div>

          {confirmDelete && (
            <div className="mt-3.5 grid gap-3 rounded-xl border border-hard/40 bg-hard-bg p-3.5">
              <p className="m-0 text-sm text-ink">
                Permanently delete all <strong>{questionCount}</strong> question
                {questionCount === 1 ? "" : "s"} from Firebase? This cannot be undone.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleDeleteAll}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-hard bg-hard px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:enabled:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  {busyAction === "delete" ? "Deleting…" : "Yes, delete all"}
                </button>
                <button
                  type="button"
                  className={BTN}
                  disabled={busyAction !== null}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {notice.text && (
            <p className={`mt-3 mb-0 text-sm ${notice.type === "err" ? "text-hard" : "text-accent"}`}>
              {notice.text}
            </p>
          )}
        </section>
      )}
    </main>
  );
}
