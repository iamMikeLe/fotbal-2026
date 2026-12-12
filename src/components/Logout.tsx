import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/useAuth";

// Route element for /logout. Lives outside RequireAuth so clearing the user
// can't trigger the login redirect. Safe to run twice (StrictMode).
export default function Logout() {
  const { logout } = useAuth();
  useEffect(() => {
    logout();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- logout changes identity every render; run once on mount
  }, []);
  return <Navigate to="/" replace />;
}
