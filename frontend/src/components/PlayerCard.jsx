import { COLORS } from "../constants/theme";

export default function PlayerCard({ player, selected, disabled, onToggle }) {
  const team = player.teamId; // populated from backend

  return (
    <div
      onClick={() => !disabled && onToggle(player._id)}
      style={{
        background:  selected ? COLORS.accent + "14" : COLORS.card,
        border:      `1px solid ${selected ? COLORS.accent : disabled ? COLORS.border + "88" : COLORS.border}`,
        borderRadius: 5, padding: "12px 14px",
        cursor:  disabled ? "not-allowed" : "pointer",
        opacity: disabled && !selected ? 0.4 : 1,
        transition: "all 0.15s", position: "relative",
      }}
    >
      {selected && (
        <span style={{ position: "absolute", top: 8, right: 10, color: COLORS.accent, fontSize: 14 }}>✓</span>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: team?.color }} />
        <span style={{ fontSize: 11, color: team?.color, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.06em" }}>
          {team?.short}
        </span>
      </div>

      <p style={{ fontWeight: 600, fontSize: 15 }}>{player.name}</p>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
        <span style={{ fontSize: 12, color: COLORS.muted }}>⚡ {player.totalKills} kills</span>
        <span style={{ fontSize: 13, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: COLORS.accent }}>
          {player.price} pts
        </span>
      </div>
    </div>
  );
}
