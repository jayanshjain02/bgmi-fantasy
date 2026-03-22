import { useState } from "react";
import { getLeaderboard, getUserTeam, getScores } from "../utils/api";
import { useApi } from "../hooks/useApi";
import { COLORS } from "../constants/theme";

const MEDAL = { 1: "#F5A623", 2: "#C0C0C0", 3: "#CD7F32" };

const mq = `
  .podium-grid   { display: grid; }
  .drawer-panel  { width: 380px; top: 0; bottom: 0; right: 0; border-radius: 0; }
  .drawer-header { padding: 16px 20px; }
  .drawer-body   { padding: 16px 20px; }

  @media (max-width: 640px) {
    .podium-grid  { display: none; }
    .drawer-panel { width: 100% !important; top: auto !important; bottom: 60px !important; border-radius: 14px 14px 0 0 !important; max-height: 82vh; overflow-y: auto; }
    .drawer-header { padding: 12px 16px; }
    .drawer-body   { padding: 12px 16px; }
  }
`;

export default function LeaderboardPage({ username }) {
  const { data: entries, loading } = useApi(getLeaderboard);
  const [viewing,     setViewing]     = useState(null);
  const [teamData,    setTeamData]    = useState(null);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError,   setTeamError]   = useState("");

  const openTeam = async (entry) => {
    if (entry.username === username) return;
    setViewing(entry.username);
    setTeamData(null); setTeamError(""); setTeamLoading(true);
    try {
      const [data, sc] = await Promise.all([getUserTeam(entry.username), getScores()]);
      setTeamData({ ...data, scores: sc || {} });
    } catch (err) { setTeamError(err.message); }
    finally { setTeamLoading(false); }
  };

  const closeDrawer = () => { setViewing(null); setTeamData(null); setTeamError(""); };

  if (loading) return <Loader />;

  const ranked  = entries || [];
  const podium  = [ranked[1], ranked[0], ranked[2]];
  const ranks   = [2, 1, 3];
  const heights = { 1: 100, 2: 75, 3: 60 };

  return (
    <>
      <style>{mq}</style>
      <div style={{ maxWidth: 700, margin: "0 auto", padding: "24px 16px" }}>
        <h2 className="heading" style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>LEADERBOARD</h2>

        {/* Desktop podium */}
        {ranked.length >= 3 && (
          <div className="podium-grid" style={{ gridTemplateColumns: "1fr 1.2fr 1fr", gap: 12, marginBottom: 24, alignItems: "end" }}>
            {podium.map((entry, i) => {
              if (!entry) return <div key={i} />;
              const rank  = ranks[i];
              const color = MEDAL[rank];
              const isMe  = entry.username === username;
              return (
                <div key={entry.username} style={{ textAlign: "center", cursor: isMe ? "default" : "pointer" }} onClick={() => !isMe && openTeam(entry)}>
                  <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, color: isMe ? COLORS.accent : COLORS.text, textDecoration: isMe ? "none" : "underline", textDecorationColor: COLORS.border }}>
                    {entry.username}
                  </p>
                  <p style={{ fontSize: 20, fontWeight: 700, color, fontFamily: "'Rajdhani', sans-serif" }}>{entry.score}</p>
                  <div style={{ background: color + "33", border: `1px solid ${color}`, borderRadius: "4px 4px 0 0", height: heights[rank], display: "flex", alignItems: "center", justifyContent: "center", marginTop: 8 }}>
                    <span style={{ color, fontSize: 24, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700 }}>#{rank}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Ranked list */}
        <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, overflow: "hidden" }}>
          {ranked.length === 0 ? (
            <p style={{ padding: 24, textAlign: "center", color: COLORS.muted, fontSize: 14 }}>No teams saved yet. Be the first!</p>
          ) : (
            ranked.map((entry, i) => {
              const isMe = entry.username === username;
              return (
                <div
                  key={entry.username}
                  onClick={() => !isMe && openTeam(entry)}
                  style={{
                    display: "flex", alignItems: "center", padding: "13px 16px",
                    borderBottom: `1px solid ${COLORS.border}22`,
                    background: viewing === entry.username ? COLORS.accent + "08" : isMe ? COLORS.accent + "10" : "transparent",
                    cursor: isMe ? "default" : "pointer",
                  }}
                >
                  <span style={{ minWidth: 30, fontSize: 13, fontWeight: 700, color: MEDAL[i + 1] ?? COLORS.muted, fontFamily: "'Rajdhani', sans-serif" }}>
                    #{i + 1}
                  </span>
                  <span style={{ flex: 1, fontWeight: 500, color: isMe ? COLORS.accent : COLORS.text, display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
                    {entry.username}
                    {isMe && <span className="tag" style={{ background: COLORS.accent + "22", color: COLORS.accent }}>YOU</span>}
                    {!isMe && <span style={{ fontSize: 10, color: COLORS.muted }}>view →</span>}
                  </span>
                  <span style={{ fontSize: 17, fontWeight: 700, fontFamily: "'Rajdhani', sans-serif", color: isMe ? COLORS.accent : COLORS.text }}>
                    {entry.score}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Team viewer drawer */}
        {viewing && (
          <TeamDrawer username={viewing} teamData={teamData} loading={teamLoading} error={teamError} onClose={closeDrawer} />
        )}
      </div>
    </>
  );
}

function TeamDrawer({ username, teamData, loading, error, onClose }) {
  const grouped = {};
  if (teamData?.players) {
    teamData.players.forEach(p => {
      const key = p.teamId?.short || "?";
      if (!grouped[key]) grouped[key] = { team: p.teamId, players: [] };
      grouped[key].players.push(p);
    });
  }
  const totalPrice = teamData?.players?.reduce((s, p) => s + (p.price || 0), 0) || 0;

  const parseScore = (pid) => {
    const raw = teamData?.scores?.[pid];
    if (!raw) return { total: 0, finishes: 0, placement: 0, penalty: 0 };
    if (typeof raw === "number") return { total: raw, finishes: 0, placement: 0, penalty: 0 };
    return { total: raw.total ?? 0, finishes: raw.finishes ?? 0, placement: raw.placement ?? 0, penalty: raw.penalty ?? 0 };
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
      <div className="drawer-panel" style={{
        position: "fixed", background: COLORS.surface,
        borderLeft: `1px solid ${COLORS.border}`,
        zIndex: 201, display: "flex", flexDirection: "column",
        animation: "slideIn 0.2s ease",
      }}>
        <style>{`
          @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
          @media (max-width: 640px) {
            @keyframes slideIn { from { transform: translateY(100%); } to { transform: translateY(0); } }
          }
        `}</style>

        {/* Drag handle — visible on mobile only */}
        <div style={{ width: 36, height: 4, background: COLORS.border, borderRadius: 2, margin: "10px auto 0", flexShrink: 0 }} />

        {/* Header */}
        <div className="drawer-header" style={{ borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div>
            <p style={{ fontSize: 10, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em", marginBottom: 3 }}>VIEWING SQUAD</p>
            <p className="heading" style={{ fontSize: 20, fontWeight: 700 }}><span style={{ color: COLORS.accent }}>{username}</span></p>
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.muted, width: 30, height: 30, borderRadius: 4, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
        </div>

        {/* Body */}
        <div className="drawer-body" style={{ flex: 1, overflowY: "auto" }}>
          {loading && <p style={{ color: COLORS.muted, textAlign: "center", paddingTop: 32 }}>Loading squad...</p>}
          {error   && <p style={{ color: COLORS.danger, textAlign: "center", paddingTop: 32 }}>{error}</p>}

          {teamData && (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
                <span style={{ fontSize: 11, color: COLORS.muted, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 3, padding: "3px 10px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600 }}>
                  {totalPrice} / 100 BP
                </span>
              </div>

              {Object.values(grouped).map(({ team, players }) => (
                <div key={team?.short} style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 7, height: 7, borderRadius: "50%", background: team?.color }} />
                    <span style={{ fontSize: 11, color: team?.color, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.06em" }}>{team?.name}</span>
                    <div style={{ flex: 1, height: "1px", background: team?.color + "33" }} />
                  </div>
                  {players.map(p => {
                    const isCaptain = teamData.captain?.toString() === p._id?.toString();
                    const sc        = parseScore(p._id?.toString());
                    const total     = isCaptain ? sc.total * 2 : sc.total;
                    return (
                    <div key={p._id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isCaptain ? COLORS.accent + "14" : COLORS.card, borderRadius: 4, padding: "8px 12px", marginBottom: 5, borderLeft: `3px solid ${isCaptain ? COLORS.accent : team?.color}` }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span style={{ fontWeight: 600, fontSize: 15 }}>{p.name}</span>
                        {isCaptain && <span style={{ fontSize: 9, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, background: COLORS.accent, color: "#0A0A0B", borderRadius: 2, padding: "1px 5px" }}>C</span>}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 12, color: COLORS.success }}>⚡ {sc.finishes}</span>
                        <span style={{ fontSize: 12, color: COLORS.accent }}>🏆 {sc.placement}</span>
                        {sc.penalty < 0 && <span style={{ fontSize: 11, color: COLORS.danger }}>{sc.penalty}</span>}
                        <span style={{ fontSize: 14, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: isCaptain ? COLORS.accent : COLORS.text, minWidth: 28, textAlign: "right" }}>
                          {total}{isCaptain && <span style={{ fontSize: 10, color: COLORS.accent }}> ×2</span>}
                        </span>
                      </div>
                    </div>
                    );
                  })}
                </div>
              ))}
            </>
          )}
        </div>

        {teamData && (
          <div style={{ padding: "12px 20px", borderTop: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, color: COLORS.muted }}>{teamData.players.length} players</span>
            <span style={{ fontSize: 11, color: COLORS.muted }}>{[...new Set(teamData.players.map(p => p.teamId?.short))].join(" · ")}</span>
          </div>
        )}
      </div>
    </>
  );
}

function Loader() {
  return <div style={{ maxWidth: 700, margin: "80px auto", textAlign: "center" }}><p style={{ color: COLORS.muted }}>Loading leaderboard...</p></div>;
}
