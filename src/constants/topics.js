export const TOPIC_STORAGE_KEY = "dsa-sheet-active-topic";

// Order here is the order topics appear on the sheet. Edit freely.
export const TOPICS = [
  "Arrays",
  "Linked Lists",
  "Stacks & Queues",
  "Sorting Algorithms",
  "Binary Search",
  "Recursion & Backtracking",
  "Dynamic Programming",
  "Programming & DSA Basics",
  "Hashing",
  "Strings",
  "Bit Manipulation",
  "Sliding Window & Two Pointers",
  "Heaps & Priority Queues",
  "Greedy Algorithms",
  "Binary Trees",
  "Binary Search Trees",
  "Graphs",
  "Tries",
  "Maths & Geometry",
  "Advanced Data Structures",
];

// Metadata for topic headers and dropdown icons.
export const TOPIC_META = {
  "Programming & DSA Basics": {
    slug: "basics",
    description: "Core language syntax, complexity analysis, and foundational patterns.",
    icon: "code",
  },
  "Sorting Algorithms": {
    slug: "sorting",
    description: "Comparison sorts, partitioning, and interval ordering.",
    icon: "sort",
  },
  "Arrays": {
    slug: "arrays",
    description: "Master array manipulation and problem-solving patterns.",
    icon: "blocks",
  },
  "Hashing": {
    slug: "hashing",
    description: "Learn hash maps, sets and frequency counting.",
    icon: "hash",
  },
  "Binary Search": {
    slug: "binary-search",
    description: "Master efficient searching and search space reduction.",
    icon: "search",
  },
  "Strings": {
    slug: "strings",
    description: "Explore string manipulation and pattern matching.",
    icon: "text",
  },
  "Recursion & Backtracking": {
    slug: "recursion-backtracking",
    description: "Subsets, permutations, and decision-tree exploration.",
    icon: "repeat",
  },
  "Bit Manipulation": {
    slug: "bit-manipulation",
    description: "Bitwise masks, XOR tricks, and power-of-two properties.",
    icon: "binary",
  },
  "Linked Lists": {
    slug: "linked-lists",
    description: "Understand pointer manipulation and linked structures.",
    icon: "list",
  },
  "Stacks & Queues": {
    slug: "stacks-queues",
    description: "Master LIFO, FIFO and monotonic structures.",
    icon: "layers",
  },
  "Sliding Window & Two Pointers": {
    slug: "sliding-window",
    description: "Fixed and variable windows over linear sequences.",
    icon: "sliders",
  },
  "Heaps & Priority Queues": {
    slug: "heaps",
    description: "Top-K queries, streaming medians, and scheduling.",
    icon: "triangle",
  },
  "Greedy Algorithms": {
    slug: "greedy",
    description: "Local optimal choices and exchange arguments.",
    icon: "zap",
  },
  "Binary Trees": {
    slug: "binary-trees",
    description: "DFS, BFS, tree diameter, and lowest common ancestor.",
    icon: "fork",
  },
  "Binary Search Trees": {
    slug: "bst",
    description: "In-order invariants, validation, and range queries.",
    icon: "branch",
  },
  "Graphs": {
    slug: "graphs",
    description: "Explore graph traversal and shortest path algorithms.",
    icon: "network",
  },
  "Dynamic Programming": {
    slug: "dynamic-programming",
    description: "Solve problems using states and optimal substructure.",
    icon: "workflow",
  },
  "Tries": {
    slug: "tries",
    description: "Prefix trees for fast dictionary and bitwise lookups.",
    icon: "tree",
  },
  "Maths & Geometry": {
    slug: "maths-geometry",
    description: "Modular arithmetic, primes, combinatorics, and coordinates.",
    icon: "calculator",
  },
  "Advanced Data Structures": {
    slug: "advanced-ds",
    description: "Segment trees, Fenwick trees, and disjoint-set unions.",
    icon: "database",
  },
};
