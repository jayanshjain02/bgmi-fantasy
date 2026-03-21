import { COLORS } from "../constants/theme";

export default function PlayerCard({ player, selected, isCaptain, disabled, onToggle }) {
  const team = player.teamId;

  return (
    <div
      onClick={() => !disabled && onToggle(player._id)}
      style={{
        background:   isCaptain ? COLORS.accent + "1A" : selected ? COLORS.accent + "0E" : COLORS.card,
        border:       `1px solid ${isCaptain ? COLORS.accent : selected ? COLORS.accent + "66" : disabled ? COLORS.border + "88" : COLORS.border}`,
        borderRadius: 5, padding: "12px 14px",
        cursor:  disabled ? "not-allowed" : "pointer",
        opacity: disabled && !selected ? 0.4 : 1,
        transition: "all 0.15s", position: "relative",
      }}
    >
      {/* Captain badge */}
      {isCaptain && (
        <span style={{ position: "absolute", top: 7, right: 8, background: COLORS.accent, color: "#0A0A0B", fontSize: 9, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, borderRadius: 2, padding: "1px 5px", letterSpacing: "0.04em" }}>
          CAPTAIN
        </span>
      )}

      {/* Selected tick (only when not captain) */}
      {selected && !isCaptain && (
        <span style={{ position: "absolute", top: 8, right: 10, color: COLORS.accent, fontSize: 13 }}>✓</span>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: team?.color }} />
        <span style={{ fontSize: 11, color: team?.color, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.06em" }}>
          {team?.short}
        </span>
      </div>

      <p style={{ fontWeight: 600, fontSize: 15, paddingRight: isCaptain ? 52 : 16 }}>{player.name}</p>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
        <span style={{ fontSize: 12, color: COLORS.muted }}>⚡ {player.totalKills} kills</span>
        <span style={{ fontSize: 13, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: COLORS.accent }}>
          {player.price} pts
        </span>
      </div>
    </div>
  );
}
