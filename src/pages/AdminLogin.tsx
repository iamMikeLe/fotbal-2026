import { useState } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { common } from "../i18n/common";
import { titles } from "../i18n/titles";
import { useAuth } from "../lib/useAuth";
import { useDocumentTitle } from "../lib/useDocumentTitle";
import { useI18n } from "../lib/useI18n";
import axios from "axios";

export default function AdminLogin() {
  const { user, login } = useAuth();
  const { t } = useI18n();
  useDocumentTitle(t(titles, "login"));
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: { pathname: string } } };
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  // After a failed login: the server's message, or "" to show the translated default.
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
      setError(msg || "");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card max-w-sm mx-auto mt-12 bg-base-100 shadow">
      <div className="card-body">
        <h1 className="card-title">{t(common, "loginTitle")}</h1>
        <form onSubmit={onSubmit} className="space-y-3">
          <label className="block">
            <span className="text-sm font-medium">{t(common, "identifierLabel")}</span>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="input input-bordered w-full mt-1"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">{t(common, "passwordLabel")}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="input input-bordered w-full mt-1"
            />
          </label>
          {error !== null && (
            <div role="alert" className="alert alert-error py-2 text-sm">
              {error || t(common, "loginFailed")}
            </div>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy && <span className="loading loading-spinner loading-sm" />}
            {busy ? t(common, "signingIn") : t(common, "signIn")}
          </button>
        </form>
      </div>
    </div>
  );
}
