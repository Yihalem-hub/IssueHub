import React, { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import HomePage from "./components/HomePage";
import Login from "./components/Login";
import Register from "./components/Register";
import ReportIssue from "./components/ReportIssue";
import MyIssues from "./components/MyIssues";
import AdminDashboard from "./components/AdminDashboard";
import FaqPage from "./components/FaqPage";
import ChatAssistant from "./components/ChatAssistant";
import NotFound from "./components/NotFound";

function RequireAuth({ children, admin = false }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

function App() {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setSidebarOpen(false), [location.pathname]);

  if (loading) return <div className="page-loader">Loading…</div>;

  if (!user) {
    return (
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <div className="app">
      <Navbar onMenu={() => setSidebarOpen((o) => !o)} />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/report" element={<RequireAuth><ReportIssue /></RequireAuth>} />
          <Route path="/report/:slug" element={<RequireAuth><ReportIssue /></RequireAuth>} />
          <Route path="/my-reports" element={<RequireAuth><MyIssues /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth admin><AdminDashboard /></RequireAuth>} />
          <Route path="/admin-dashboard" element={<Navigate to="/admin" replace />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <ChatAssistant />
    </div>
  );
}

export default App;
