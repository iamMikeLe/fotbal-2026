import { Link, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="min-h-full flex flex-col bg-base-200">
      <div className="navbar bg-neutral text-neutral-content shadow-sm">
        <div className="max-w-3xl mx-auto w-full px-2">
          <div className="flex-1">
            <Link to="/" className="btn btn-ghost font-display text-xl tracking-wide">⚽ Amaterský Fotbal ⚽</Link>
          </div>
        </div>
      </div>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
