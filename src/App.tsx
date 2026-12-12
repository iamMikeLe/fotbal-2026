import { BrowserRouter, Outlet, Route, Routes } from "react-router-dom";
import AdminBar from "./components/AdminBar";
import Logout from "./components/Logout";
import Layout from "./components/Layout";
import RequireAuth from "./components/RequireAuth";
import Home from "./pages/Home";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminDebts from "./pages/AdminDebts";
import AdminPlayers from "./pages/AdminPlayers";
import AdminSession from "./pages/AdminSession";
import PublicSession from "./pages/PublicSession";
import PastGame from "./pages/PastGame";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="s/:id" element={<PublicSession />} />
          <Route path="past/:id" element={<PastGame />} />
          <Route path="logout" element={<Logout />} />
          <Route path="admin/login" element={<AdminLogin />} />
          <Route
            element={
              <RequireAuth>
                <AdminBar />
                <Outlet />
              </RequireAuth>
            }
          >
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="admin/debts" element={<AdminDebts />} />
            <Route path="admin/players" element={<AdminPlayers />} />
            <Route path="admin/s/:id" element={<AdminSession />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
