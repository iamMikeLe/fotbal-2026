import { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { admin } from "../i18n/admin";
import { useAuth } from "../lib/useAuth";
import { useI18n } from "../lib/useI18n";

export default function AdminBar() {
  const { t } = useI18n();
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const onUnpaid = pathname.startsWith("/admin/debts");
  const links = [
    { to: "/admin", label: t(admin, "sessions"), current: !onUnpaid },
    { to: "/admin/debts", label: t(admin, "unpaid"), current: onUnpaid },
  ];

  // Log out only once the bar has left the screen. Clearing the user while an
  // admin page is still mounted makes RequireAuth redirect to the login page
  // instead of home.
  const leaving = useRef(false);
  const latestLogout = useRef(logout);
  useEffect(() => {
    latestLogout.current = logout;
  });
  useEffect(
    () => () => {
      if (leaving.current) latestLogout.current();
    },
    [],
  );

  const handleLogout = () => {
    leaving.current = true;
    navigate("/");
  };

  return (
    <nav aria-label={t(admin, "adminMenu")} className="flex items-center gap-2 mb-6">
      <div className="join flex-1">
        {links.map(({ to, label, current }) => (
          <Link
            key={to}
            to={to}
            aria-current={current ? "page" : undefined}
            className={`btn btn-sm join-item ${current ? "btn-primary" : "btn-outline"}`}
          >
            {label}
          </Link>
        ))}
      </div>
      <button type="button" onClick={handleLogout} className="btn btn-sm btn-ghost">
        {t(admin, "logOut")}
      </button>
    </nav>
  );
}
