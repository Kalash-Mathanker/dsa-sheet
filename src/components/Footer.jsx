import { Lock } from "lucide-react";

/**
 * Low-profile footer showing the admin sign-in trigger when logged out.
 */
export default function Footer({ showAdminLogin, onLogin }) {
  if (!showAdminLogin) return null;
  return (
    <footer className="mt-10 flex justify-center">
      <button
        type="button"
        onClick={onLogin}
        className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent px-2 py-1 text-xs text-muted opacity-55 transition-opacity hover:text-ink hover:opacity-100"
      >
        <Lock size={12} aria-hidden="true" /> Admin
      </button>
    </footer>
  );
}
