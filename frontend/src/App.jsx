import { useState, useEffect } from "react";
import "./index.css";

import NavBar          from "./components/NavBar";
import FeedbackButton  from "./components/FeedbackButton";
import LoginScreen     from "./pages/LoginScreen";
import HomePage        from "./pages/HomePage";
import TeamBuilder     from "./pages/TeamBuilder";
import StatsPage       from "./pages/StatsPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import AdminLogin      from "./pages/AdminLogin";
import AdminDashboard  from "./pages/AdminDashboard";
import { getSettings } from "./utils/api";

export default function App() {
  const [username,  setUsername]  = useState(() => localStorage.getItem("bgmi_username") || "");
  const [page,      setPage]      = useState("home");
  const [myTeam,    setMyTeam]    = useState([]);
  const [settings,  setSettings]  = useState(null);
  const [isAdmin,   setIsAdmin]   = useState(() => !!localStorage.getItem("bgmi_admin_token"));

  // Detect /admin route
  const isAdminRoute = window.location.pathname.startsWith("/admin");

  // Fetch global settings (registration open/closed, tournament name)
  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch(() => {}); // fail silently — non-critical
  }, []);

  // ── Admin flow ──────────────────────────────────────────────────────────────
  if (isAdminRoute) {
    if (!isAdmin) {
      return (
        <AdminLogin onLogin={() => setIsAdmin(true)} />
      );
    }
    return (
      <AdminDashboard
        onLogout={() => {
          localStorage.removeItem("bgmi_admin_token");
          setIsAdmin(false);
        }}
      />
    );
  }

  // ── User flow ───────────────────────────────────────────────────────────────
  if (!username) {
    return (
      <LoginScreen
        onLogin={(name) => setUsername(name)}
      />
    );
  }

  return (
    <div style={{ minHeight: "100vh" }}>
      <NavBar
        page={page}
        setPage={setPage}
        username={username}
        registrationOpen={settings?.registrationOpen}
      />

      {page === "home" && (
        <HomePage setPage={setPage} settings={settings} />
      )}
      {page === "team" && (
        <TeamBuilder
          myTeam={myTeam}
          setMyTeam={setMyTeam}
          registrationOpen={settings?.registrationOpen}
        />
      )}
      {page === "stats" && (
        <StatsPage myTeam={myTeam} />
      )}
      {page === "leaderboard" && (
        <LeaderboardPage username={username} />
      )}

      <FeedbackButton page={page} />
    </div>
  );
}
