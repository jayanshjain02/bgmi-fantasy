import { useState } from "react";
import { COLORS } from "../constants/theme";
import { loginAdmin } from "../utils/api";

export default function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const handleSubmit = async () => {
    if (!username.trim() || !password) return;
    setLoading(true); setError("");
    try {
      const { token } = await loginAdmin(username.trim(), password);
      localStorage.setItem("bgmi_admin_token", token);
      onLogin();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 380, textAlign: "center" }}>
        <div style={{ marginBottom: 32 }}>
          <span style={{ color: COLORS.accent, fontSize: 36 }}>⚙</span>
          <h1 className="heading" style={{ fontSize: 32, fontWeight: 700, marginTop: 8 }}>
            ADMIN <span style={{ color: COLORS.accent }}>PANEL</span>
          </h1>
          <p style={{ color: COLORS.muted, marginTop: 6, fontSize: 14 }}>BGMI Fantasy — Tournament Control</p>
        </div>

        <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 28 }}>
          <div style={{ marginBottom: 14 }}>
            <label>USERNAME</label>
            <input type="text" placeholder="admin" value={username} onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSubmit()} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>PASSWORD</label>
            <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSubmit()} />
          </div>
          {error && <p style={{ color: COLORS.danger, fontSize: 13, marginBottom: 12 }}>{error}</p>}
          <button className="btn-accent" style={{ width: "100%", padding: "12px", fontSize: 15 }} onClick={handleSubmit} disabled={loading}>
            {loading ? "LOGGING IN..." : "LOGIN →"}
          </button>
        </div>
      </div>
    </div>
  );
}
