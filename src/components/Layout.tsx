import { Link, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="min-h-full flex flex-col bg-base-200">
      <div className="navbar bg-base-100 shadow-sm">
        <div className="max-w-3xl mx-auto w-full px-2">
          <div className="flex-1">
            <Link to="/" className="btn btn-ghost text-lg">⚽ Fotbal amatérských banánů a vajec ⚽</Link>
          </div>
        </div>
      </div>
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
