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

function DisclaimerPopup({ onClose }) {
  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.75)",
      zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20,
    }}>
      <div style={{
        background: "#1C1835",
        border: "1px solid #2E2A4A",
        borderRadius: 12,
        maxWidth: 420,
        width: "100%",
        padding: 32,
        textAlign: "center",
        animation: "popIn 0.2s ease",
      }}>
        <style>{`@keyframes popIn { from { opacity:0; transform:scale(0.92); } to { opacity:1; transform:scale(1); } }`}</style>

        {/* Icon */}
        <div style={{ fontSize: 36, marginBottom: 12 }}>🎮</div>

        {/* Title */}
        <p style={{
          fontFamily: "'Rajdhani', sans-serif",
          fontSize: 22, fontWeight: 700,
          color: "#F0EEF8",
          letterSpacing: "0.06em",
          marginBottom: 6,
        }}>
          WELCOME TO<br /><span style={{ color: "#F5C842" }}>BGMI FANTASY</span>
        </p>

        {/* Divider */}
        <div style={{ width: 40, height: 2, background: "#7B5FD4", borderRadius: 1, margin: "12px auto" }} />

        {/* Body */}
        <p style={{
          fontFamily: "'Barlow', sans-serif",
          fontSize: 14, color: "#C4BFDF",
          lineHeight: 1.7, marginBottom: 20,
        }}>
          This is a <strong style={{ color: "#F0EEF8" }}>free, fan-made fantasy game</strong> built purely for fun and community engagement.<br /><br />
          There is <strong style={{ color: "#F5C842" }}>no money involved</strong> — no entry fees, no prizes, no betting of any kind.<br /><br />
          Build your squad, pick your captain, and enjoy the tournament! 🏆
        </p>

        {/* Button */}
        <button
          onClick={onClose}
          style={{
            background: "#F5C842",
            color: "#0D0B1A",
            border: "none",
            borderRadius: 6,
            padding: "12px 32px",
            fontFamily: "'Rajdhani', sans-serif",
            fontWeight: 700,
            fontSize: 15,
            letterSpacing: "0.06em",
            cursor: "pointer",
            width: "100%",
          }}
        >
          LET'S GO →
        </button>

        <p style={{ fontFamily: "'Barlow', sans-serif", fontSize: 11, color: "#7A749A", marginTop: 12 }}>
          Unofficial fan platform · Not affiliated with Krafton Inc.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [username,         setUsername]         = useState(() => localStorage.getItem("bgmi_username") || "");
  const [page,             setPage]             = useState("home");
  const [myTeam,           setMyTeam]           = useState([]);
  const [settings,         setSettings]         = useState(null);
  const [isAdmin,          setIsAdmin]          = useState(() => !!localStorage.getItem("bgmi_admin_token"));
  const [showDisclaimer,   setShowDisclaimer]   = useState(false);

  const isAdminRoute = window.location.pathname.startsWith("/admin");

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch(() => {});
  }, []);

  // Show popup once per session (not on every page reload)
  useEffect(() => {
    if (!isAdminRoute && username) {
      const seen = sessionStorage.getItem("bgmi_disclaimer_seen");
      if (!seen) {
        setShowDisclaimer(true);
      }
    }
  }, [username, isAdminRoute]);

  const handleCloseDisclaimer = () => {
    sessionStorage.setItem("bgmi_disclaimer_seen", "1");
    setShowDisclaimer(false);
  };

  if (isAdminRoute) {
    if (!isAdmin) return <AdminLogin onLogin={() => setIsAdmin(true)} />;
    return (
      <AdminDashboard onLogout={() => { localStorage.removeItem("bgmi_admin_token"); setIsAdmin(false); }} />
    );
  }

  if (!username) {
    return <LoginScreen onLogin={(name) => setUsername(name)} />;
  }

  return (
    <div style={{ minHeight: "100vh" }}>
      <NavBar page={page} setPage={setPage} username={username} registrationOpen={settings?.registrationOpen} />

      {page === "home"        && <HomePage setPage={setPage} settings={settings} />}
      {page === "team"        && <TeamBuilder myTeam={myTeam} setMyTeam={setMyTeam} registrationOpen={settings?.registrationOpen} />}
      {page === "stats"       && <StatsPage myTeam={myTeam} />}
      {page === "leaderboard" && <LeaderboardPage username={username} />}

      <FeedbackButton page={page} />

      {showDisclaimer && <DisclaimerPopup onClose={handleCloseDisclaimer} />}
    </div>
  );
}
