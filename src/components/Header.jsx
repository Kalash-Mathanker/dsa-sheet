import { Plus, Settings, Upload } from "lucide-react";
import { BTN, BTN_PRIMARY } from "../constants/ui";

/**
 * Top bar displaying app title, settings toggle, and admin actions when signed in.
 */
export default function Header({
  user,
  isAdmin,
  hasQuestions,
  isSettings,
  onOpenSettings,
  onAdd,
  onImportSeed,
  onLogout,
}) {
  return (
    <header className="mb-3 flex items-start justify-between gap-3 sm:mb-5 sm:items-center">
      <div className="min-w-0 flex-1">
        {isSettings ? (
          <>
            <h1 className="m-0 text-xl font-semibold tracking-tight sm:text-2xl">Settings</h1>
            <p className="mt-0.5 mb-0 text-sm text-muted">
              Customize theme, accent color, and reading font.
            </p>
          </>
        ) : (
          <h1 className="m-0 flex items-center">
            <img
              src="/icons/dsa-icon.png"
              alt="DSA Sheet"
              className="h-9 w-9 object-contain sm:h-11 sm:w-11"
            />
          </h1>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
        {user && !isSettings && isAdmin && (
          <button type="button" className={BTN_PRIMARY} onClick={onAdd}>
            <Plus size={15} aria-hidden="true" /> Add question
          </button>
        )}
        {user && !isSettings && isAdmin && !hasQuestions && (
          <button type="button" className={BTN} onClick={onImportSeed}>
            <Upload size={15} aria-hidden="true" /> Import sample
          </button>
        )}
        {user && !isSettings && (
          <button type="button" className={BTN} onClick={onLogout}>Log out</button>
        )}
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={isSettings ? "Close settings" : "Open settings"}
          title={isSettings ? "Back to sheet" : "Settings"}
          aria-pressed={isSettings}
          className={[
            "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[9px] border transition-colors",
            isSettings
              ? "border-accent bg-accent-soft text-accent"
              : "border-line bg-surface text-muted hover:border-accent hover:text-ink",
          ].join(" ")}
        >
          <Settings size={16} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
