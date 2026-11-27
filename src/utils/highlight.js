const esc = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const KW = new Set(
  (
    "function return if else elif for while do switch case default break continue " +
    "const let var int long double float char bool void auto struct class public private static final " +
    "new def lambda pass import export from in of as try catch throw async await " +
    "true false True False null None nullptr vector string size_t sizeof typeof include using namespace"
  ).split(" ")
);

// Tiny highlighter: returns escaped HTML with colored spans.
export function hl(code) {
  const re = /(\/\/.*|#.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(\d+)\b|\b([A-Za-z_]\w*)\b/g;
  let out = "", last = 0, m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    const [t, c, s, n, w] = m;
    out += c ? `<span class="c">${esc(t)}</span>`
      : s ? `<span class="s">${esc(t)}</span>`
      : n ? `<span class="n">${t}</span>`
      : KW.has(w) ? `<span class="k">${t}</span>` : esc(t);
    last = re.lastIndex;
  }
  return out + esc(code.slice(last));
}
