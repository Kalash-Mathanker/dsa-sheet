import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// For GitHub Pages add: base: "/your-repo-name/"
export default defineConfig({ plugins: [react()] });
