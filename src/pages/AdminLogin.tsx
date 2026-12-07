import { useState } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../lib/useAuth";
import axios from "axios";

export default function AdminLogin() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: { pathname: string } } };
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/admin" replace />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(identifier, password);
      nav(loc.state?.from?.pathname || "/admin", { replace: true });
    } catch (err) {
      const msg =
        axios.isAxiosError(err) &&
        (err.response?.data as { error?: { message?: string } } | undefined)?.error?.message;
      setError(msg || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card max-w-sm mx-auto mt-12 bg-base-100 shadow">
      <div className="card-body">
        <h1 className="card-title">Admin login</h1>
        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="email or username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            className="input input-bordered w-full"
          />
          <input
            type="password"
            placeholder="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="input input-bordered w-full"
          />
          {error && <div className="alert alert-error py-2 text-sm">{error}</div>}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy && <span className="loading loading-spinner loading-sm" />}
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
