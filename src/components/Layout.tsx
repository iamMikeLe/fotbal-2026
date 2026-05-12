import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-full flex flex-col bg-base-200">
      <div className="navbar bg-base-100 shadow-sm">
        <div className="max-w-3xl mx-auto w-full px-2">
          <div className="flex-1">
            <Link to="/" className="btn btn-ghost text-lg">⚽ Fotbal 2026</Link>
          </div>
          <div className="flex-none gap-2">
            {user ? (
              <>
                <Link to="/admin" className="btn btn-ghost btn-sm">Admin</Link>
                <button onClick={logout} className="btn btn-ghost btn-sm">Logout</button>
              </>
            ) : (
              <Link to="/admin/login" className="btn btn-ghost btn-sm">Admin login</Link>
            )}
          </div>
        </div>
      </div>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
