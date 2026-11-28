import { useEffect, useRef, useState } from "react";
import { TOPICS } from "../constants/topics";
import { EXAMPLE_TYPES, SUPPORTED_LANGUAGES } from "../constants/questions";
import { BTN, BTN_DANGER, BTN_PRIMARY, FIELD_CLS } from "../constants/ui";

const blankSol = () => ({ label: "", language: "javascript", time: "", space: "", approach: "", code: "" });
const blankExample = () => ({ type: "auto", input: "", output: "", explanation: "" });
const blank = {
  title: "", link: "", topic: TOPICS[0], difficulty: "Easy", order: "", tags: "",
  time: "", space: "", statement: "", crux: "", approach: "", pitfalls: "", followUps: "",
  examples: [blankExample()],
  solutions: [blankSol()],
};
const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);

const VALID_EXAMPLE_TYPES = new Set(EXAMPLE_TYPES.map((t) => t.id));
const VALID_DIFFICULTIES = new Set(["Easy", "Medium", "Hard"]);

function toEditableValue(val) {
  if (val === undefined || val === null) return "";
  return typeof val === "string" ? val : JSON.stringify(val, null, 2);
}

function toStringList(val, sep) {
  if (Array.isArray(val)) return val.map((x) => String(x ?? "").trim()).filter(Boolean).join(sep);
  return typeof val === "string" ? val : "";
}

function toFormState(q, fallbackTopic = TOPICS[0]) {
  const examples = Array.isArray(q.examples) && q.examples.length
    ? q.examples.map((ex) => {
        const rawType = ex?.type === "linkedlist" ? "linked-list" : ex?.type;
        return {
          ...blankExample(),
          ...(ex || {}),
          type: VALID_EXAMPLE_TYPES.has(rawType) ? rawType : "auto",
          input: toEditableValue(ex?.input),
          output: toEditableValue(ex?.output),
          explanation: ex?.explanation || "",
        };
      })
    : [blankExample()];

  const solutions = Array.isArray(q.solutions) && q.solutions.length
    ? q.solutions.map((s, i) => ({
        ...blankSol(),
        ...(s || {}),
        language: SUPPORTED_LANGUAGES.includes(s?.language) ? s.language : "javascript",
        time: s?.time || (i === 0 ? q.time || "" : ""),
        space: s?.space || (i === 0 ? q.space || "" : ""),
        approach: s?.approach || (i === 0 ? q.approach || "" : ""),
      }))
    : [blankSol()];

  return {
    ...blank,
    ...q,
    topic: TOPICS.includes(q.topic) ? q.topic : fallbackTopic,
    difficulty: VALID_DIFFICULTIES.has(q.difficulty) ? q.difficulty : blank.difficulty,
    order:
      typeof q.order === "number" && Number.isFinite(q.order)
        ? String(q.order)
        : typeof q.order === "string"
          ? q.order
          : "",
    tags: toStringList(q.tags, ", "),
    pitfalls: toStringList(q.pitfalls, "\n"),
    followUps: toStringList(q.followUps, "\n"),
    examples,
    solutions,
  };
}

function parsePastedQuestion(raw) {
  let cleaned = raw.trim();
  const fence = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) cleaned = fence[1].trim();
  if (!cleaned) throw new Error("Paste a question JSON object first.");

  const parsed = JSON.parse(cleaned);
  const obj = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new Error("Expected a JSON object for the question.");
  }
  return obj;
}

function parseExampleValue(raw) {
  const s = (raw || "").trim();
  if (!s) return "";
  if (s.startsWith("[") || s.startsWith("{") || s === "true" || s === "false" || /^-?\d+(\.\d+)?$/.test(s)) {
    try {
      return JSON.parse(s);
    } catch {
      return s;
    }
  }
  return s;
}

const Field = ({ label, children, className = "mb-2.5 grid gap-1" }) => (
  <div className={className}>
    <label className="text-[13px] text-muted">{label}</label>
    {children}
  </div>
);

/**
 * Modal dialog for creating or editing a DSA question, its examples, and its approaches.
 */
export default function QuestionForm({ initial, defaultTopic, getNextOrder, onSave, onCancel }) {
  const ref = useRef(null);
  const [v, setV] = useState(() =>
    initial ? toFormState(initial, blank.topic) : { ...blank, topic: defaultTopic || blank.topic }
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showJson, setShowJson] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [jsonErr, setJsonErr] = useState("");

  const applyJson = () => {
    try {
      const parsed = parsePastedQuestion(jsonText);
      setV((prev) => {
        const next = toFormState(parsed, prev.topic);
        if (prev.id) next.id = prev.id;
        else delete next.id;
        return next;
      });
      setJsonErr("");
      setErr("");
      setShowJson(false);
    } catch (e) {
      setJsonErr(e.message || "Invalid JSON.");
    }
  };

  useEffect(() => { ref.current.showModal(); }, []);

  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const setSol = (i, k, val) =>
    setV({ ...v, solutions: v.solutions.map((s, j) => (j === i ? { ...s, [k]: val } : s)) });
  const setEx = (i, k, val) =>
    setV({ ...v, examples: v.examples.map((ex, j) => (j === i ? { ...ex, [k]: val } : ex)) });
  const onTab = (i) => (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const t = e.target, s = t.selectionStart;
    setSol(i, "code", t.value.slice(0, s) + "    " + t.value.slice(t.selectionEnd));
    requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; });
  };

  const submit = async () => {
    if (!v.title.trim()) { setErr("Add a title."); return; }
    setBusy(true); setErr("");
    const { id, ...rest } = v;
    const sols = v.solutions
      .filter((s) => s.code.trim() || s.approach.trim())
      .map((s) => ({
        ...s,
        label: s.label.trim() || "Solution",
        time: s.time.trim(),
        space: s.space.trim(),
        approach: s.approach.trim(),
      }));
    const examples = v.examples
      .filter((ex) => ex.input.trim() || ex.output.trim())
      .map((ex) => ({
        type: ex.type || "auto",
        input: parseExampleValue(ex.input),
        output: parseExampleValue(ex.output),
        ...(ex.explanation.trim() ? { explanation: ex.explanation.trim() } : {}),
      }));
    const rawOrder = String(v.order ?? "").trim();
    const numericOrder = Number(rawOrder);
    const resolvedOrder =
      rawOrder !== "" && Number.isFinite(numericOrder)
        ? numericOrder
        : !id && getNextOrder
          ? getNextOrder(v.topic)
          : undefined;
    const data = {
      ...rest,
      title: v.title.trim(),
      link: v.link.trim(),
      statement: v.statement.trim(),
      time: v.time.trim() || sols[0]?.time || "",
      space: v.space.trim() || sols[0]?.space || "",
      approach: sols[0]?.approach || v.approach.trim(),
      tags: v.tags.split(",").map((t) => t.trim()).filter(Boolean),
      pitfalls: lines(v.pitfalls),
      followUps: lines(v.followUps),
      examples,
      solutions: sols,
    };
    if (resolvedOrder !== undefined) data.order = resolvedOrder;
    else delete data.order;
    try { await onSave(data, id); }
    catch (e) {
      setErr(
        e?.code === "permission-denied"
          ? "Could not save. Make sure you are signed in as the admin."
          : `Could not save: ${e?.message || "Unknown error"}`
      );
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      className="max-h-[90vh] w-[min(620px,94vw)] overflow-y-auto rounded-[14px] border border-line bg-surface px-[22px] py-5 text-ink"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xl font-semibold">{initial ? "Edit question" : "Add question"}</h2>
        <button
          type="button"
          className={BTN}
          onClick={() => {
            setShowJson((s) => !s);
            setJsonErr("");
          }}
        >
          {showJson ? "Hide JSON" : "Paste JSON"}
        </button>
      </div>
      {showJson && (
        <div className="mb-3.5 rounded-lg border border-dashed border-line bg-bg/60 p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-muted">
              Paste a question JSON object (markdown ```json fences are fine)
            </span>
            {jsonText && (
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-[11px] text-muted hover:text-ink"
                onClick={() => {
                  setJsonText("");
                  setJsonErr("");
                }}
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            className={`${FIELD_CLS} font-mono text-xs`}
            rows={5}
            placeholder={'{\n  "title": "Two Sum",\n  "topic": "Arrays & Hashing",\n  "difficulty": "Easy",\n  ...\n}'}
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              if (jsonErr) setJsonErr("");
            }}
          />
          {jsonErr && <div className="mt-1.5 text-xs text-red-400">{jsonErr}</div>}
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              className={BTN}
              onClick={() => {
                setShowJson(false);
                setJsonErr("");
              }}
            >
              Cancel
            </button>
            <button type="button" className={BTN_PRIMARY} onClick={applyJson}>
              Fill form
            </button>
          </div>
        </div>
      )}
      <Field label="Title"><input className={FIELD_CLS} value={v.title} onChange={set("title")} /></Field>
      <Field label="Problem link"><input className={FIELD_CLS} value={v.link} onChange={set("link")} /></Field>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Field label="Topic">
          <select className={FIELD_CLS} value={v.topic} onChange={set("topic")}>
            {TOPICS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Level">
          <select className={FIELD_CLS} value={v.difficulty} onChange={set("difficulty")}>
            {["Easy", "Medium", "Hard"].map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Order (learning path)">
          <input
            type="number"
            step="any"
            placeholder="Auto (end)"
            className={FIELD_CLS}
            value={v.order}
            onChange={set("order")}
          />
        </Field>
      </div>

      <Field label="Tags (comma separated)"><input className={FIELD_CLS} value={v.tags} onChange={set("tags")} /></Field>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Field label="Best time complexity"><input className={FIELD_CLS} value={v.time} onChange={set("time")} /></Field>
        <Field label="Best space complexity"><input className={FIELD_CLS} value={v.space} onChange={set("space")} /></Field>
      </div>

      <Field label="Problem statement (blank line between paragraphs)">
        <textarea className={FIELD_CLS} rows="3" value={v.statement} onChange={set("statement")} />
      </Field>

      <div className="mt-3 mb-1.5 text-[13px] font-medium text-muted">Examples</div>
      {v.examples.map((ex, i) => (
        <div className="mb-2.5 rounded-[10px] border border-dashed border-line p-2.5" key={i}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-muted">Example {i + 1}</span>
            <select
              aria-label={`Example ${i + 1} format`}
              className="rounded-lg border border-line bg-canvas px-2 py-1 text-xs"
              value={ex.type}
              onChange={(e) => setEx(i, "type", e.target.value)}
            >
              {EXAMPLE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
          <Field label="Input (JSON object/array, 1 -> 2 -> 3, or text)">
            <textarea
              className={`${FIELD_CLS} font-mono text-xs`}
              rows="2"
              value={ex.input}
              onChange={(e) => setEx(i, "input", e.target.value)}
            />
          </Field>
          <Field label="Output (JSON or text)">
            <input
              className={`${FIELD_CLS} font-mono text-xs`}
              value={ex.output}
              onChange={(e) => setEx(i, "output", e.target.value)}
            />
          </Field>
          <Field label="Explanation (optional)">
            <input
              className={FIELD_CLS}
              value={ex.explanation}
              onChange={(e) => setEx(i, "explanation", e.target.value)}
            />
          </Field>
          {v.examples.length > 1 && (
            <button
              type="button"
              className={BTN_DANGER}
              onClick={() => setV({ ...v, examples: v.examples.filter((_, j) => j !== i) })}
            >
              Remove example
            </button>
          )}
        </div>
      ))}

      <div className="mb-3">
        <button type="button" className={BTN} onClick={() => setV({ ...v, examples: [...v.examples, blankExample()] })}>
          Add example
        </button>
      </div>

      <Field label="The crux (what the question really wants)">
        <textarea className={FIELD_CLS} rows="2" value={v.crux} onChange={set("crux")} />
      </Field>

      {v.solutions.map((s, i) => (
        <div className="mb-2.5 rounded-[10px] border border-dashed border-line p-2.5" key={i}>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Field label="Approach name (tab label)">
              <input className={FIELD_CLS} value={s.label} onChange={(e) => setSol(i, "label", e.target.value)} />
            </Field>
            <Field label="Language">
              <select className={FIELD_CLS} value={s.language} onChange={(e) => setSol(i, "language", e.target.value)}>
                {SUPPORTED_LANGUAGES.map((l) => <option key={l}>{l}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Field label="Time complexity">
              <input className={FIELD_CLS} value={s.time} onChange={(e) => setSol(i, "time", e.target.value)} />
            </Field>
            <Field label="Space complexity">
              <input className={FIELD_CLS} value={s.space} onChange={(e) => setSol(i, "space", e.target.value)} />
            </Field>
          </div>
          <Field label="Approach (blank line between paragraphs)">
            <textarea className={FIELD_CLS} rows="3" value={s.approach} onChange={(e) => setSol(i, "approach", e.target.value)} />
          </Field>
          <Field label="Code">
            <textarea
              className={`${FIELD_CLS} whitespace-pre font-mono text-[13px] leading-normal [tab-size:4]`}
              rows="7"
              value={s.code}
              onKeyDown={onTab(i)}
              onChange={(e) => setSol(i, "code", e.target.value)}
            />
          </Field>
          {v.solutions.length > 1 && (
            <button
              type="button"
              className={BTN_DANGER}
              onClick={() => setV({ ...v, solutions: v.solutions.filter((_, j) => j !== i) })}
            >
              Remove approach
            </button>
          )}
        </div>
      ))}

      <button type="button" className={BTN} onClick={() => setV({ ...v, solutions: [...v.solutions, blankSol()] })}>
        Add another approach
      </button>

      <Field label="Edge cases and mistakes (one per line)" className="mt-3.5 mb-2.5 grid gap-1">
        <textarea className={FIELD_CLS} rows="3" value={v.pitfalls} onChange={set("pitfalls")} />
      </Field>
      <Field label="Follow-ups (one per line)">
        <textarea className={FIELD_CLS} rows="3" value={v.followUps} onChange={set("followUps")} />
      </Field>

      {err && <p className="mt-2 mb-0 text-sm text-hard">{err}</p>}
      <div className="mt-3.5 flex justify-end gap-2.5">
        <button type="button" className={BTN} onClick={() => ref.current.close()}>Cancel</button>
        <button type="button" className={BTN_PRIMARY} onClick={submit} disabled={busy}>
          {busy ? "Saving" : "Save question"}
        </button>
      </div>
    </dialog>
  );
}
