# Question JSON & Example Authoring Spec (AI Reference)

Use this specification when generating question objects for `src/data/seed.json` or filling fields in `QuestionForm`. Follow the exact enum values, structure, and rendering rules below so every question displays and saves to Firestore cleanly.

---

## 1. Output Contract (JSON Schema)

Output either a single JSON object or an array of objects matching this shape:

```json
{
  "topic": "Arrays",
  "title": "Two Sum",
  "link": "https://leetcode.com/problems/two-sum",
  "difficulty": "Easy",
  "tags": ["hash-map"],
  "time": "O(n)",
  "space": "O(n)",
  "statement": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.",
  "examples": [
    {
      "type": "array",
      "input": {
        "nums": [2, 7, 11, 15],
        "target": 9
      },
      "output": [0, 1],
      "explanation": "Because nums[0] + nums[1] == 9, we return [0, 1]."
    }
  ],
  "crux": "Trade space for time with a hash map so each complement lookup takes O(1).",
  "approach": "Walk the array once while storing value -> index in a map. Check target - nums[i] before inserting nums[i].",
  "solutions": [
    {
      "label": "Hash map",
      "language": "javascript",
      "time": "O(n)",
      "space": "O(n)",
      "approach": "Walk the array once while storing value -> index in a map. Check target - nums[i] before inserting nums[i].",
      "code": "function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}"
    }
  ],
  "pitfalls": [
    "Look up the complement before inserting the current element so you never reuse the same index.",
    "Return indices, not values."
  ],
  "followUps": [
    "What if the array is sorted? (Two pointers, O(1) space)",
    "What if multiple valid pairs exist?"
  ]
}
```

### Strict Field Rules

| Field | Type | Required | Rules |
| :--- | :--- | :--- | :--- |
| `topic` | `string` | Yes | **Exact match** from the Valid Topics enum below. |
| `title` | `string` | Yes | Non-empty problem title. |
| `link` | `string` | No | Must start with `http://` or `https://` (otherwise ignored). |
| `difficulty` | `string` | Yes | Exact match: `"Easy"`, `"Medium"`, or `"Hard"`. |
| `tags` | `string[]` | No | Lowercase kebab-case strings (e.g. `["two-pointers", "binary-search"]`). |
| `time` | `string` | No | **Best/optimal** time complexity (e.g. `"O(n log n)"`). |
| `space` | `string` | No | **Best/optimal** space complexity (e.g. `"O(1)"`). |
| `statement` | `string` | No | Problem statement. Separate paragraphs with `\n\n`. Keep plain text (no markdown headers). |
| `examples` | `Example[]` | No | Array of `{ type, input, output, explanation? }`. See Section 3 for strict visual rules. |
| `crux` | `string` | No | 1–2 crisp sentences capturing the core trick/invariant for fast revision. |
| `approach` | `string` | No | Fallback explanation (usually copy `solutions[0].approach`). Separate paragraphs with `\n\n`. |
| `solutions` | `Solution[]` | Yes | At least 1 solution tab. Put the **most optimal** approach first (or clearly label brute force vs optimal). |
| `solutions[].label` | `string` | Yes | Tab label: short approach name (e.g. `"Hash map"`, `"Two pointers"`, `"Bottom-up DP"`). |
| `solutions[].language` | `string` | Yes | Exact match: `"javascript"`, `"cpp"`, `"java"`, or `"python"`. |
| `solutions[].time` | `string` | No | Complexity for **this** approach (overrides top-level `time` inside the tab). |
| `solutions[].space` | `string` | No | Space complexity for **this** approach. |
| `solutions[].approach` | `string` | No | Approach explanation specific to this tab. Separate paragraphs with `\n\n`. |
| `solutions[].code` | `string` | Yes | Clean, runnable solution code. Use 2-space indentation and **single-line comments only** (`//` or `#`, never `/* ... */` multi-line comments) because syntax highlighting splits by `\n`. |
| `pitfalls` | `string[]` | No | Concise edge cases / common bugs (1 sentence per item). |
| `followUps` | `string[]` | No | Interview follow-up questions (1 sentence per item). |

---

## 2. Valid Enums

### `topic` (Must match verbatim)
- `"Arrays"`
- `"Linked Lists"`
- `"Stacks & Queues"`
- `"Sorting Algorithms"`
- `"Binary Search"`
- `"Recursion & Backtracking"`
- `"Dynamic Programming"`
- `"Programming & DSA Basics"`
- `"Hashing"`
- `"Strings"`
- `"Bit Manipulation"`
- `"Sliding Window & Two Pointers"`
- `"Heaps & Priority Queues"`
- `"Greedy Algorithms"`
- `"Binary Trees"`
- `"Binary Search Trees"`
- `"Graphs"`
- `"Tries"`
- `"Maths & Geometry"`
- `"Advanced Data Structures"`

### `difficulty`
`"Easy"` | `"Medium"` | `"Hard"`

### `solutions[].language`
`"javascript"` | `"cpp"` | `"java"` | `"python"`

### `examples[].type`
`"auto"` | `"array"` | `"linked-list"` | `"matrix"` | `"tree"` | `"graph"` | `"stack"` | `"queue"` | `"text"`

---

## 3. Tricky Rules for `examples[]` (Read Carefully)

`ExampleBlock.jsx` renders `input` and `output` visually based on `example.type`, value shape, and parameter key names. Follow these exact rules so visuals never render broken:

### Rule 1: How `example.type` Propagates to `input` and `output`
- If `example.input` is an object (e.g. `{ "nums": [1, 2], "k": 3 }`), **every** property passes `example.type` down to `ValueRenderer`.
- **CRITICAL**: If `input` contains **different** data structures at the same time (for example, a binary tree `root` AND an array `inorder`, or a graph `edges` AND an array `queries`), **set `"type": "auto"`** and rely on the reserved key names in Rule 2! Otherwise setting `"type": "tree"` will try to render `inorder` as a tree too.
- On `output`:
  - If `type` is `"tree"` and `output` is a 2D array (`[[3], [9, 20]]`), it automatically renders as a **Matrix**.
  - If `type` is `"graph"` or `"matrix"` and `output` is a 1D array (`[0, 1, 2]`), it automatically renders as an **Array**.
  - If `type` is `"linked-list"` and `output` is a scalar (`true`, `false`, `5`), it falls back to scalar text.
  - If `type` is `"linked-list"` and `output` is a 1D array (`[5, 4, 3, 2, 1]`), it renders as a **Linked List**.

### Rule 2: Reserved Key Names in `"auto"` Mode
When `type` is `"auto"` (and the value is a 1D array or `->` string):

| Parameter Key Name (case-insensitive) | Rendered Visual |
| :--- | :--- |
| `head`, `list`, `l1`, `l2` | Linked List (`[a] → [b] → null`) |
| `root`, `tree`, `t1`, `t2` | Binary Tree (SVG level-order diagram) |
| `edges`, `adj`, `graph` | Graph edge chips (`u → v`) |
| `stack`, `st` | Stack (`bottom […] top`) |
| `queue`, `q` | Queue (`front […] back`) |
| Any other key with 2D array (`[[...]]`) | Matrix grid |
| Any other key with 1D array (`[...]`) | Indexed Array (`0`, `1`, `2`...) |

### Rule 3: Binary Tree Array Format (LeetCode Sparse Level-Order)
`TreeView` reconstructs trees using **LeetCode sparse level-order** (a queue pops each non-null node and reads its two children left-to-right; **do NOT emit `null` children for already-`null` parents**).

Example — right-skewed tree `1 -> right: 2 -> left: 3`:
- **Correct**: `[1, null, 2, 3]`
- **Wrong** (heap padding): `[1, null, 2, null, null, 3]`

### Rule 4: Linked List Cycles (`pos`)
In `"linked-list"` (or `"auto"` with key `head` / `list`), if the `input` object includes `"pos": <number >= 0>`, the renderer omits the trailing `→ null` so a cyclic list does not falsely show a null terminator:

```json
{
  "type": "linked-list",
  "input": {
    "head": [3, 2, 0, -4],
    "pos": 1
  },
  "output": true,
  "explanation": "Tail connects to node index 1."
}
```

### Rule 5: Graph Edge List Format Only
`GraphView` expects an **edge list** (`[[u, v], ...]` or weighted `[[u, v, w], ...]`). Each inner array renders as `edge[0] → edge[1]` (plus `(edge[2])` if present).
- Do **not** pass a variable-length adjacency list under `"type": "graph"` because `GraphView` only reads `edge[0]`, `edge[1]`, `edge[2]`.
- If a problem specifically shows an adjacency list with 3+ neighbors per node, use `"type": "matrix"` or `"type": "text"`.

### Rule 6: Filling `QuestionForm` Fields vs Raw JSON
When pasting into `QuestionForm` instead of `seed.json`:
- **Input / Output**: Paste valid JSON directly (e.g. `{"nums": [2, 7, 11, 15], "target": 9}` or `[0, 1]`). Strings starting with `[`, `{`, digits, `true`, or `false` are parsed with `JSON.parse` on save; anything else (like `"abcabcbb"` or `"1 -> 2 -> 3"`) is saved as a string.
- **Tags**: Comma-separated in the form (`hash-map, array`).
- **Pitfalls / Follow-ups**: One item per line in the form.

### Rule 7: Firestore Compatibility
- Never include `undefined`, `NaN`, or `Infinity` (not valid JSON).
- 2D arrays (matrices, intervals, edge lists) are safe in `seed.json` and `QuestionForm` (`questionsApi.js` encodes/decodes nested arrays automatically for Firestore). Avoid 3D+ nested structures.

---

## 4. Reference Examples by Structure

### Array
```json
{
  "type": "array",
  "input": { "nums": [-1, 0, 3, 5, 9, 12], "target": 9 },
  "output": 4
}
```

### Linked List
```json
{
  "type": "linked-list",
  "input": { "head": [1, 2, 3, 4, 5] },
  "output": [5, 4, 3, 2, 1]
}
```

### Matrix / Grid / Intervals
```json
{
  "type": "matrix",
  "input": { "intervals": [[1, 3], [2, 6], [8, 10], [15, 18]] },
  "output": [[1, 6], [8, 10], [15, 18]]
}
```

### Binary Tree / BST (Mixed Output Type)
```json
{
  "type": "tree",
  "input": { "root": [3, 9, 20, null, null, 15, 7] },
  "output": [[3], [9, 20], [15, 7]],
  "explanation": "Level-order traversal returns values grouped by depth."
}
```

### Mixed Tree + Array Input (`type: "auto"`)
```json
{
  "type": "auto",
  "input": {
    "preorder": [3, 9, 20, 15, 7],
    "inorder": [9, 3, 15, 20, 7]
  },
  "output": [3, 9, 20, null, null, 15, 7]
}
```
*(Note: Here `output` is a tree array, so if you want `output` rendered as an SVG tree instead of an indexed array, either put `"root"` in an object `{ "root": [3, 9, 20, null, null, 15, 7] }` or use `"type": "tree"` when `input` doesn't have arrays that shouldn't be trees.)*

### Graph (Weighted)
```json
{
  "type": "graph",
  "input": { "n": 3, "edges": [[0, 1, 4], [1, 2, 2], [0, 2, 7]], "src": 0 },
  "output": [0, 4, 6]
}
```

### Stack / Queue
```json
{
  "type": "stack",
  "input": { "stack": [2, 5, 1, 8] },
  "output": [8, 1, 5, 2]
}
```

### String / Text
```json
{
  "type": "text",
  "input": { "s": "()[]{}" },
  "output": true
}
```
