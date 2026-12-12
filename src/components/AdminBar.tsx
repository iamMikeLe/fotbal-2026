import { Link, useLocation, useNavigate } from "react-router-dom";
import { admin } from "../i18n/admin";
import { useI18n } from "../lib/useI18n";

export default function AdminBar() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const onUnpaid = pathname.startsWith("/admin/debts");
  const onPlayers = pathname.startsWith("/admin/players");
  const links = [
    { to: "/admin", label: t(admin, "sessions"), current: !onUnpaid && !onPlayers },
    { to: "/admin/debts", label: t(admin, "unpaid"), current: onUnpaid },
    { to: "/admin/players", label: t(admin, "players"), current: onPlayers },
  ];

  // /logout clears the session, then replaces itself with home, so Back
  // doesn't return to an admin page.
  const handleLogout = () => navigate("/logout", { replace: true });

  return (
    <nav aria-label={t(admin, "adminMenu")} className="flex items-center gap-2 mb-6">
      <div className="join flex-1">
        {links.map(({ to, label, current }) => (
          <Link
            key={to}
            to={to}
            aria-current={current ? "page" : undefined}
            className={`btn btn-sm min-h-11 join-item ${current ? "btn-primary" : "btn-outline"}`}
          >
            {label}
          </Link>
        ))}
      </div>
      <button type="button" onClick={handleLogout} className="btn btn-sm min-h-11 btn-ghost">
        {t(admin, "logOut")}
      </button>
    </nav>
  );
}
