import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { common } from "../i18n/common";
import { useAuth } from "../lib/useAuth";
import { useI18n } from "../lib/useI18n";

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const loc = useLocation();
  if (loading) {
    return (
      <div className="p-6">
        <span className="loading loading-spinner" role="status" aria-label={t(common, "loading")} />
      </div>
    );
  }
  if (!user) return <Navigate to="/admin/login" state={{ from: loc }} replace />;
  return <>{children}</>;
}
