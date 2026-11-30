import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, Code2, Copy, Maximize2, Minimize2, WrapText } from "lucide-react";
import { hl } from "../utils/highlight";

/**
 * Code viewer with clean padding, icon-only wrap/fullscreen/copy controls, and fullscreen mode.
 */
export default function CodeViewer({
  code,
  language,
  time,
  space,
  fullscreen,
  onToggleFullscreen,
}) {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(true);

  const lines = hl(code).split("\n");

  const iconBtn = (active = false) =>
    [
      "inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border p-0 text-xs font-medium text-code-ink transition-all",
      active
        ? "border-accent/70 bg-[color:var(--copy-bg)] opacity-100"
        : "border-[color:var(--copy-line)] bg-[color:var(--copy-bg)] opacity-80 hover:border-accent hover:opacity-100",
    ].join(" ");

  const content = (
    <div
      role="tabpanel"
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-code-bg text-code-ink"
          : "overflow-hidden rounded-[10px] border border-[color:var(--code-line)] bg-code-bg text-code-ink"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--code-line)] bg-[color:var(--code-bar)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono font-medium opacity-85">
            <Code2 size={13} aria-hidden="true" />
            {language || "code"}
          </span>
          {(time || space) && (
            <span className="font-mono opacity-75">
              {[time, space].filter(Boolean).join(" · ")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={wrap}
            aria-label={wrap ? "Disable line wrap" : "Enable line wrap"}
            title={wrap ? "Disable wrap" : "Wrap long lines"}
            onClick={() => setWrap((w) => !w)}
            className={iconBtn(wrap)}
          >
            <WrapText size={13} aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-pressed={fullscreen}
            aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen code"}
            title={fullscreen ? "Exit fullscreen (Esc)" : "Fullscreen"}
            onClick={() => onToggleFullscreen(!fullscreen)}
            className={iconBtn(fullscreen)}
          >
            {fullscreen ? <Minimize2 size={13} aria-hidden="true" /> : <Maximize2 size={13} aria-hidden="true" />}
          </button>

          <button
            type="button"
            aria-label={copied ? "Copied code" : "Copy code"}
            title={copied ? "Copied" : "Copy code"}
            onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true)).catch(() => {})}
            className={iconBtn(copied)}
          >
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div
        className={
          fullscreen
            ? "flex-1 overflow-auto p-1"
            : wrap
              ? "overflow-x-hidden"
              : "overflow-x-auto"
        }
      >
        <table className="w-full border-collapse font-mono text-xs leading-[1.6] [tab-size:2] sm:text-[13px]">
          <tbody>
            {lines.map((lineHtml, idx) => {
              const padTop = idx === 0 ? "pt-3.5" : "pt-0.5";
              const padBottom = idx === lines.length - 1 ? "pb-3.5" : "pb-0.5";
              return (
                <tr key={idx}>
                  <td
                    aria-hidden="true"
                    className={`w-px select-none border-r border-[color:var(--code-line)] pr-2 pl-2.5 text-right align-top tabular-nums opacity-55 sm:pr-3 sm:pl-3.5 ${padTop} ${padBottom}`}
                  >
                    {idx + 1}
                  </td>
                  <td
                    className={`px-4 align-top ${padTop} ${padBottom} ${
                      wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
                    }`}
                    dangerouslySetInnerHTML={{ __html: lineHtml || "&nbsp;" }}
                  />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return fullscreen ? createPortal(content, document.body) : content;
}
