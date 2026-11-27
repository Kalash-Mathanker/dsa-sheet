import {
  ArrowUpDown, Binary, Blocks, Calculator, Code, Database, FolderTree,
  GitBranch, GitFork, Hash, Layers, List, Network, Repeat, Search,
  SlidersHorizontal, Sparkles, Text, Triangle, Workflow, Zap,
} from "lucide-react";

const TOPIC_ICONS = {
  code: Code,
  sort: ArrowUpDown,
  blocks: Blocks,
  hash: Hash,
  search: Search,
  text: Text,
  repeat: Repeat,
  binary: Binary,
  list: List,
  layers: Layers,
  sliders: SlidersHorizontal,
  triangle: Triangle,
  zap: Zap,
  fork: GitFork,
  branch: GitBranch,
  network: Network,
  workflow: Workflow,
  tree: FolderTree,
  sparkles: Sparkles,
  calculator: Calculator,
  database: Database,
};

/**
 * Renders the Lucide icon configured for a topic metadata key.
 */
export default function TopicIcon({ name, size = 15, className = "text-accent shrink-0" }) {
  const Icon = TOPIC_ICONS[name];
  return Icon ? <Icon className={className} size={size} aria-hidden="true" /> : null;
}
