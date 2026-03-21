import { useState } from "react";
import { COLORS } from "../constants/theme";
import { loginUser } from "../utils/api";

export default function LoginScreen({ onLogin }) {
  const [name,    setName]    = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError("");
    try {
      const { token, username, isNew } = await loginUser(name.trim());
      if (!isNew) {
        setError("This username is already taken. Please choose a different one.");
        setLoading(false);
        return;
      }
      localStorage.setItem("bgmi_token",    token);
      localStorage.setItem("bgmi_username", username);
      onLogin(username);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 400, textAlign: "center" }}>
        <div style={{ marginBottom: 40 }}>
          <span style={{ color: COLORS.accent, fontSize: 40 }}>◈</span>
          <h1 className="heading" style={{ fontSize: 40, fontWeight: 700, marginTop: 8 }}>
            BGMI <span style={{ color: COLORS.accent }}>FANTASY</span>
          </h1>
          <p style={{ color: COLORS.muted, marginTop: 8, fontSize: 15 }}>The ultimate BGMI eSports fantasy experience</p>
        </div>

        <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 32 }}>
          <p className="heading" style={{ fontSize: 18, fontWeight: 700, marginBottom: 20, letterSpacing: "0.06em" }}>ENTER YOUR NAME</p>

          <input
            type="text"
            placeholder="Your gaming tag..."
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSubmit()}
            style={{ marginBottom: 12 }}
          />

          {error && <p style={{ color: COLORS.danger, fontSize: 13, marginBottom: 12 }}>{error}</p>}

          <button className="btn-accent" style={{ width: "100%", padding: "13px", fontSize: 15 }} onClick={handleSubmit} disabled={loading}>
            {loading ? "ENTERING..." : "ENTER THE ARENA →"}
          </button>
        </div>
      </div>
    </div>
  );
}
