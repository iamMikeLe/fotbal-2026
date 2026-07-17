import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import RequireAuth from "./components/RequireAuth";
import Home from "./pages/Home";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminDebts from "./pages/AdminDebts";
import AdminSession from "./pages/AdminSession";
import AdminGame from "./pages/AdminGame";
import PublicSession from "./pages/PublicSession";
import PastGame from "./pages/PastGame";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="s/:id" element={<PublicSession />} />
          <Route path="past/:id" element={<PastGame />} />
          <Route path="admin/login" element={<AdminLogin />} />
          <Route
            path="admin"
            element={
              <RequireAuth>
                <AdminDashboard />
              </RequireAuth>
            }
          />
          <Route
            path="admin/debts"
            element={
              <RequireAuth>
                <AdminDebts />
              </RequireAuth>
            }
          />
          <Route
            path="admin/s/:id"
            element={
              <RequireAuth>
                <AdminSession />
              </RequireAuth>
            }
          />
          <Route
            path="admin/s/:id/game"
            element={
              <RequireAuth>
                <AdminGame />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
