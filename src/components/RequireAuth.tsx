import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../lib/useAuth";

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="p-6"><span className="loading loading-spinner" /></div>;
  if (!user) return <Navigate to="/admin/login" state={{ from: loc }} replace />;
  return <>{children}</>;
}
