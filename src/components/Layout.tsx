import { Link, Outlet } from "react-router-dom";
import { common } from "../i18n/common";
import { useI18n } from "../lib/useI18n";
import type { Language } from "../lib/useI18n";

const LANGUAGES: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "cs", label: "CZ" },
];

export default function Layout() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div className="min-h-full flex flex-col bg-base-200">
      <div className="navbar bg-neutral text-neutral-content shadow-sm">
        <div className="max-w-3xl mx-auto w-full px-2 flex items-center">
          <div className="flex-1">
            <Link to="/" className="btn btn-ghost font-display text-xl tracking-wide">⚽ {t(common, "brand")} ⚽</Link>
          </div>
          <div role="group" aria-label={t(common, "language")} className="join">
            {LANGUAGES.map(({ code, label }) => (
              <button
                key={code}
                type="button"
                aria-pressed={language === code}
                onClick={() => setLanguage(code)}
                className={`btn btn-sm join-item ${language === code ? "btn-primary" : "btn-ghost"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
