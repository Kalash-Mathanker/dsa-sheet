/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", '"JetBrains Mono"', "monospace"],
      },
      colors: {
        canvas: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        accent: "var(--accent)",
        "accent-soft": "var(--accent-soft)",
        "accent-ink": "var(--accent-ink)",
        easy: "var(--easy)",
        "easy-bg": "var(--easy-bg)",
        med: "var(--med)",
        "med-bg": "var(--med-bg)",
        hard: "var(--hard)",
        "hard-bg": "var(--hard-bg)",
        "code-bg": "var(--code-bg)",
        "code-ink": "var(--code-ink)",
      },
    },
  },
  plugins: [],
};
