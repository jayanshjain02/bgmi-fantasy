import { useState } from "react";
import { getPlayers, getScores } from "../utils/api";
import { useApi } from "../hooks/useApi";
import { COLORS } from "../constants/theme";

const mq = `
  .stats-table  { display: block; }
  .stats-cards  { display: none; }
  .stats-header { display: flex; }

  @media (max-width: 640px) {
    .stats-table  { display: none; }
    .stats-cards  { display: flex; }
    .stats-header { flex-direction: column; align-items: flex-start; gap: 12px; }
  }
`;

export default function StatsPage({ myTeam }) {
  const [sortBy, setSortBy] = useState("points");
  const { data: players, loading: pLoading } = useApi(getPlayers);
  const { data: scores,  loading: sLoading } = useApi(getScores);

  if (pLoading || sLoading) return <Loader />;

  const rows = (players || []).map(p => {
    const pid   = p._id.toString();
    const sc    = scores?.[pid] || { total: 0, finishes: 0, placement: 0, penalty: 0 };
    return { ...p, points: sc.total, posPts: sc.placement, penalty: sc.penalty, inMyTeam: myTeam.includes(pid) };
  }).sort((a, b) => {
    if (sortBy === "points") return b.points - a.points;
    if (sortBy === "finishes")  return b.totalFinishes - a.totalFinishes;
    return b.price - a.price;
  });

  return (
    <>
      <style>{mq}</style>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>

        <div className="stats-header" style={{ alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 className="heading" style={{ fontSize: 22, fontWeight: 700 }}>PLAYER STATS</h2>
          <div style={{ display: "flex", gap: 6 }}>
            {["points", "finishes", "price"].map(s => (
              <button key={s} onClick={() => setSortBy(s)} className={sortBy === s ? "btn-accent" : "btn-ghost"} style={{ padding: "6px 12px", fontSize: 11 }}>
                {s.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop table */}
        <div className="stats-table" style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 80px 80px 80px 80px", padding: "10px 16px", borderBottom: `1px solid ${COLORS.border}`, background: COLORS.surface }}>
            {["PLAYER","TEAM","PRICE","FINISHES","POS PTS","TOTAL"].map(h => (
              <span key={h} style={{ fontSize: 11, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em" }}>{h}</span>
            ))}
          </div>
          {rows.map((p, i) => (
            <div key={p._id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 80px 80px 80px 80px", padding: "11px 16px", borderBottom: `1px solid ${COLORS.border}22`, background: p.inMyTeam ? COLORS.accent + "08" : "transparent" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ color: COLORS.muted, fontSize: 12, minWidth: 20 }}>#{i + 1}</span>
                <span style={{ fontWeight: 500 }}>{p.name}</span>
                {p.inMyTeam && <span className="tag" style={{ background: COLORS.accent + "22", color: COLORS.accent }}>MY TEAM</span>}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: p.teamId?.color }} />
                <span style={{ fontSize: 13, color: p.teamId?.color }}>{p.teamId?.short}</span>
              </div>
              <span style={{ fontSize: 13, color: COLORS.accent, fontWeight: 600 }}>{p.price}</span>
              <span style={{ fontSize: 13 }}>{p.totalFinishes}</span>
              <span style={{ fontSize: 13 }}>{p.posPts}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: p.inMyTeam ? COLORS.accent : COLORS.text }}>{p.points}</span>
            </div>
          ))}
        </div>

        {/* Mobile cards */}
        <div className="stats-cards" style={{ flexDirection: "column", gap: 8 }}>
          {rows.map((p, i) => (
            <div key={p._id} style={{ background: p.inMyTeam ? COLORS.accent + "0E" : COLORS.card, border: `1px solid ${p.inMyTeam ? COLORS.accent + "44" : COLORS.border}`, borderRadius: 6, padding: "12px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: COLORS.muted, fontSize: 12 }}>#{i + 1}</span>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: p.teamId?.color }} />
                  <span style={{ fontWeight: 600, fontSize: 15 }}>{p.name}</span>
                  {p.inMyTeam && <span className="tag" style={{ background: COLORS.accent + "22", color: COLORS.accent }}>MY TEAM</span>}
                </div>
                <span style={{ fontSize: 20, fontWeight: 700, fontFamily: "'Rajdhani', sans-serif", color: p.inMyTeam ? COLORS.accent : COLORS.text }}>
                  {p.points}
                </span>
              </div>
              <div style={{ display: "flex", gap: 16 }}>
                <Stat label="TEAM"    value={p.teamId?.short} color={p.teamId?.color} />
                <Stat label="PRICE"   value={`${p.price} BP`} color={COLORS.accent} />
                <Stat label="FINISHES"   value={p.totalFinishes} />
                <Stat label="POS PTS" value={p.posPts} />
              </div>
            </div>
          ))}
        </div>

      </div>
    </>
  );
}

function Stat({ label, value, color }) {
  return (
    <div>
      <p style={{ fontSize: 9, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.06em", marginBottom: 2 }}>{label}</p>
      <p style={{ fontSize: 13, fontWeight: 500, color: color || COLORS.text }}>{value}</p>
    </div>
  );
}

function Loader() {
  return <div style={{ maxWidth: 1100, margin: "80px auto", textAlign: "center" }}><p style={{ color: COLORS.muted }}>Loading stats...</p></div>;
}
