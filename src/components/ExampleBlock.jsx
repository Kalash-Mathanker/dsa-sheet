import { ArrowRight } from "lucide-react";

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isMatrix = (v) => Array.isArray(v) && v.length > 0 && Array.isArray(v[0]);

function formatScalar(v) {
  if (v === null) return "null";
  if (v === undefined) return "";
  return typeof v === "string" ? v : JSON.stringify(v);
}

function parseLinkedNodes(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === "string" && val.includes("->")) {
    return val
      .split("->")
      .map((s) => s.trim())
      .filter((s) => s && !/^(null|none|nullptr)$/i.test(s));
  }
  return null;
}

function detectKind(val, explicitType, keyHint = "") {
  if (explicitType && explicitType !== "auto") {
    if (explicitType === "linkedlist") return "linked-list";
    return explicitType;
  }
  if (/^(edges|adj|graph)$/i.test(keyHint) && Array.isArray(val)) return "graph";
  if (isMatrix(val)) return "matrix";
  if (typeof val === "string" && val.includes("->")) return "linked-list";
  if (Array.isArray(val)) {
    if (/^(head|list|l1|l2)$/i.test(keyHint)) return "linked-list";
    if (/^(root|tree|t1|t2)$/i.test(keyHint)) return "tree";
    if (/^(stack|st)$/i.test(keyHint)) return "stack";
    if (/^(queue|q)$/i.test(keyHint)) return "queue";
    return "array";
  }
  return "text";
}

function ArrayView({ items }) {
  if (!Array.isArray(items)) return <code className="font-mono text-xs">{formatScalar(items)}</code>;
  if (items.length === 0) return <code className="font-mono text-xs text-muted">[]</code>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item, i) => (
        <div key={i} className="grid justify-items-center gap-0.5">
          <span className="min-w-[30px] rounded-md border border-line bg-surface px-2 py-1 text-center font-mono text-xs font-medium text-ink">
            {formatScalar(item)}
          </span>
          <span className="font-mono text-xs text-muted opacity-65">{i}</span>
        </div>
      ))}
    </div>
  );
}

function LinkedListView({ val, hasCycle }) {
  const nodes = parseLinkedNodes(val);
  if (!nodes) return <code className="font-mono text-xs">{formatScalar(val)}</code>;
  if (nodes.length === 0) return <code className="font-mono text-xs italic text-muted">null</code>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {nodes.map((node, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="min-w-[30px] rounded-lg border border-accent/40 bg-surface px-2.5 py-1 text-center font-mono text-xs font-medium text-ink">
            {formatScalar(node)}
          </span>
          {(i < nodes.length - 1 || !hasCycle) && (
            <ArrowRight size={13} className="shrink-0 text-muted" aria-hidden="true" />
          )}
        </div>
      ))}
      {!hasCycle && <span className="font-mono text-xs italic text-muted">null</span>}
    </div>
  );
}

function MatrixView({ rows }) {
  if (!isMatrix(rows)) return <code className="font-mono text-xs">{formatScalar(rows)}</code>;
  return (
    <div className="inline-grid gap-1 rounded-lg border border-line bg-surface p-1.5">
      {rows.map((row, r) => (
        <div key={r} className="flex gap-1">
          {row.map((cell, c) => (
            <span
              key={c}
              className="min-w-[30px] rounded border border-line bg-canvas px-2 py-1 text-center font-mono text-xs font-medium text-ink"
            >
              {formatScalar(cell)}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function StackQueueView({ items, kind }) {
  if (!Array.isArray(items)) return <code className="font-mono text-xs">{formatScalar(items)}</code>;
  if (items.length === 0) return <code className="font-mono text-xs text-muted">[]</code>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted">{kind === "stack" ? "bottom" : "front"}</span>
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1">
        {items.map((item, i) => (
          <span
            key={i}
            className="min-w-[28px] rounded border border-line bg-canvas px-2 py-0.5 text-center font-mono text-xs font-medium text-ink"
          >
            {formatScalar(item)}
          </span>
        ))}
      </div>
      <span className="text-xs text-muted">{kind === "stack" ? "top" : "back"}</span>
    </div>
  );
}

/**
 * Builds a level-order binary tree SVG from a LeetCode-style array like [3, 9, 20, null, null, 15, 7].
 */
function TreeView({ arr }) {
  if (!Array.isArray(arr) || arr.length === 0) {
    return <code className="font-mono text-xs italic text-muted">null</code>;
  }

  // Reconstruct parent/child relationships using LeetCode sparse level-order rules.
  const nodes = [];
  const edges = [];
  const rootVal = arr[0];
  if (rootVal === null || rootVal === undefined) {
    return <code className="font-mono text-xs italic text-muted">null</code>;
  }

  const root = { val: rootVal, depth: 0, idx: 0 };
  nodes.push(root);
  const q = [root];
  let i = 1;
  while (q.length && i < arr.length) {
    const parent = q.shift();
    for (const side of [-1, 1]) {
      if (i >= arr.length) break;
      const v = arr[i++];
      if (v !== null && v !== undefined) {
        const child = { val: v, depth: parent.depth + 1, side, parent };
        nodes.push(child);
        edges.push([parent, child]);
        q.push(child);
      }
    }
  }

  // Assign x positions via in-order-like recursive layout for clean spacing.
  const maxDepth = Math.max(...nodes.map((n) => n.depth));
  const childMap = new Map();
  for (const [p, c] of edges) {
    const entry = childMap.get(p) || {};
    if (c.side === -1) entry.left = c;
    else entry.right = c;
    childMap.set(p, entry);
  }

  let cursor = 0;
  function layout(node) {
    if (!node) return;
    const ch = childMap.get(node) || {};
    layout(ch.left);
    node.x = cursor++;
    layout(ch.right);
  }
  layout(root);

  const stepX = 42;
  const stepY = 46;
  const pad = 22;
  const width = Math.max(120, cursor * stepX + pad * 2 - stepX);
  const height = (maxDepth + 1) * stepY + 12;

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface p-2">
      <svg width={width} height={height} className="block" role="img" aria-label="Binary tree">
        {edges.map(([p, c], idx) => (
          <line
            key={idx}
            x1={pad + p.x * stepX}
            y1={20 + p.depth * stepY}
            x2={pad + c.x * stepX}
            y2={20 + c.depth * stepY}
            stroke="var(--line)"
            strokeWidth="1.5"
          />
        ))}
        {nodes.map((n, idx) => (
          <g key={idx} transform={`translate(${pad + n.x * stepX}, ${20 + n.depth * stepY})`}>
            <circle r="13" fill="var(--bg)" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="1.5" />
            <text
              textAnchor="middle"
              dy="0.35em"
              fill="var(--ink)"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="500"
            >
              {String(n.val)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function GraphView({ val }) {
  // Supports edge list [[u, v], ...] or [[u, v, w], ...]
  if (!isMatrix(val)) {
    return <code className="font-mono text-xs">{formatScalar(val)}</code>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {val.map((edge, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 font-mono text-xs font-medium text-ink"
        >
          <span>{formatScalar(edge[0])}</span>
          <ArrowRight size={12} className="text-muted" aria-hidden="true" />
          <span>{formatScalar(edge[1])}</span>
          {edge.length > 2 && <span className="text-muted">({formatScalar(edge[2])})</span>}
        </span>
      ))}
    </div>
  );
}

function tryParseJsonString(v) {
  if (typeof v !== "string") return v;
  const s = v.trim();
  if ((s.startsWith("[") && s.endsWith("]")) || (s.startsWith("{") && s.endsWith("}"))) {
    try {
      return JSON.parse(s);
    } catch {
      return v;
    }
  }
  return v;
}

function ValueRenderer({ value, type, keyHint = "", hasCycle = false }) {
  const resolved = type === "text" ? value : tryParseJsonString(value);

  if (isPlainObject(resolved)) {
    const cycleFlag = typeof resolved.pos === "number" && resolved.pos >= 0;
    return (
      <div className="grid gap-2">
        {Object.entries(resolved).map(([k, v]) => (
          <div key={k} className="flex flex-wrap items-start gap-2">
            <span className="pt-1 font-mono text-xs font-medium text-muted">{k} =</span>
            <ValueRenderer
              value={v}
              type={type}
              keyHint={k}
              hasCycle={cycleFlag && /^(head|list)$/i.test(k)}
            />
          </div>
        ))}
      </div>
    );
  }

  const kind = detectKind(resolved, type, keyHint);
  if (kind === "tree") return isMatrix(resolved) ? <MatrixView rows={resolved} /> : <TreeView arr={resolved} />;
  if (kind === "graph") return isMatrix(resolved) ? <GraphView val={resolved} /> : Array.isArray(resolved) ? <ArrayView items={resolved} /> : <code className="whitespace-pre-wrap font-mono text-xs font-medium text-ink">{formatScalar(resolved)}</code>;
  if (kind === "matrix") return isMatrix(resolved) ? <MatrixView rows={resolved} /> : Array.isArray(resolved) ? <ArrayView items={resolved} /> : <code className="whitespace-pre-wrap font-mono text-xs font-medium text-ink">{formatScalar(resolved)}</code>;
  if (kind === "linked-list") return <LinkedListView val={resolved} hasCycle={hasCycle} />;
  if (kind === "stack" || kind === "queue") return <StackQueueView items={resolved} kind={kind} />;
  if (kind === "array") return <ArrayView items={resolved} />;
  return (
    <code className="whitespace-pre-wrap font-mono text-xs font-medium text-ink">
      {formatScalar(resolved)}
    </code>
  );
}

/**
 * Renders structured or plain-text DSA examples (array, linked list, matrix, tree, graph, stack, queue, text).
 */
export default function ExampleBlock({ example, index }) {
  const type = example?.type || "auto";
  const hasInput = example?.input !== undefined && example?.input !== "";
  const hasOutput = example?.output !== undefined && example?.output !== "";

  return (
    <div className="grid gap-2.5 rounded-xl border border-line bg-canvas p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted">Example {index + 1}</span>
        {type !== "auto" && (
          <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-medium text-muted">
            {type}
          </span>
        )}
      </div>

      {hasInput && (
        <div className="grid gap-1">
          <span className="text-xs font-medium text-muted">Input</span>
          <ValueRenderer value={example.input} type={type} />
        </div>
      )}

      {hasOutput && (
        <div className="grid gap-1">
          <span className="text-xs font-medium text-muted">Output</span>
          <ValueRenderer value={example.output} type={type} />
        </div>
      )}

      {example?.explanation && (
        <p className="m-0 border-t border-line/70 pt-2 text-xs leading-relaxed text-muted">
          <strong className="font-semibold text-ink">Explanation: </strong>
          {example.explanation}
        </p>
      )}
    </div>
  );
}
