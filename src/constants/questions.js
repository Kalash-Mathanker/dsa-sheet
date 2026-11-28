export const DIFFICULTY_RANK = { Easy: 0, Medium: 1, Hard: 2 };
export const DIFFICULTY_LEVELS = ["", "Easy", "Medium", "Hard"];
export const SUPPORTED_LANGUAGES = ["javascript", "cpp", "java", "python"];
export const EXAMPLE_TYPES = [
  { id: "auto", label: "Auto" },
  { id: "array", label: "Array" },
  { id: "linked-list", label: "Linked List" },
  { id: "matrix", label: "Matrix" },
  { id: "tree", label: "Tree" },
  { id: "graph", label: "Graph" },
  { id: "stack", label: "Stack" },
  { id: "queue", label: "Queue" },
  { id: "text", label: "Text" },
];

export function compareByLearningPath(a, b) {
  const aHas = typeof a.order === "number" && Number.isFinite(a.order);
  const bHas = typeof b.order === "number" && Number.isFinite(b.order);
  if (aHas && bHas && a.order !== b.order) return a.order - b.order;
  if (aHas !== bHas) return aHas ? -1 : 1;
  if ((a.createdAt || 0) !== (b.createdAt || 0)) return (a.createdAt || 0) - (b.createdAt || 0);
  return a.title.localeCompare(b.title);
}
