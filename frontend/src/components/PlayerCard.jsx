import { useState } from "react";
import { COLORS, FONTS } from "../constants/theme";

/**
 * PlayerCard — two modes:
 *  - "select" (registrationOpen): click to add/remove, C button to set captain
 *  - "view"   (registration closed): tap to expand and see points breakdown
 */
export default function PlayerCard({
  player,
  selected,
  isCaptain,
  disabled,
  onToggle,
  registrationOpen,
  scores,           // { kills, posPts, total } — shown in view mode
}) {
  const [expanded, setExpanded] = useState(false);
  const team = player.teamId;
  const isViewMode = registrationOpen === false;

  const handleClick = () => {
    if (isViewMode) { setExpanded(e => !e); return; }
    if (!disabled) onToggle(player._id);
  };

  const borderColor = isCaptain
    ? COLORS.accent
    : selected
    ? COLORS.accent + "66"
    : disabled
    ? COLORS.border + "55"
    : COLORS.border;

  const bgColor = isCaptain
    ? COLORS.accent + "1A"
    : selected
    ? COLORS.accent + "0E"
    : COLORS.card;

  return (
    <div
      onClick={handleClick}
      style={{
        background:   bgColor,
        border:       `1px solid ${borderColor}`,
        borderRadius: 8,
        overflow:     "hidden",
        cursor:       (disabled && !isViewMode) ? "not-allowed" : "pointer",
        opacity:      disabled && !selected && !isViewMode ? 0.4 : 1,
        transition:   "all 0.15s",
        position:     "relative",
      }}
    >
      {/* Team logo banner */}
      <div style={{
        background:     team?.color + "22",
        borderBottom:   `1px solid ${team?.color + "33"}`,
        height:         80,
        display:        "flex",
        alignItems:     "center",
        justifyContent: "center",
        position:       "relative",
        overflow:       "hidden",
      }}>
        {/* Background color wash */}
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${team?.color}33, transparent)` }} />

        {/* Logo or fallback */}
        {team?.logoUrl ? (
          <img
            src={team.logoUrl}
            alt={team.short}
            style={{ height: 52, width: 52, objectFit: "contain", position: "relative", zIndex: 1 }}
            onError={e => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
          />
        ) : null}
        <div style={{
          display:         team?.logoUrl ? "none" : "flex",
          alignItems:      "center",
          justifyContent:  "center",
          width:           52,
          height:          52,
          borderRadius:    8,
          background:      team?.color + "33",
          border:          `1px solid ${team?.color + "55"}`,
          position:        "relative",
          zIndex:          1,
        }}>
          <span style={{ fontSize: 16, color: team?.color, fontFamily: FONTS.heading, fontWeight: 700 }}>{team?.short}</span>
        </div>

        {/* Captain crown */}
        {isCaptain && (
          <div style={{
            position: "absolute", top: 6, left: 7,
            fontSize: 16, filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.5))",
          }}>
            👑
          </div>
        )}

        {/* Selected tick */}
        {selected && !isCaptain && (
          <div style={{ position: "absolute", top: 6, right: 7, width: 18, height: 18, borderRadius: "50%", background: COLORS.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "#0A0A0B", fontSize: 10, fontWeight: 700 }}>✓</span>
          </div>
        )}
      </div>

      {/* Card body */}
      <div style={{ padding: "10px 12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
          <div style={{ width: 5, height: 5, borderRadius: "50%", background: team?.color, flexShrink: 0 }} />
          <span style={{ fontSize: 10, color: team?.color, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.06em" }}>
            {team?.short}
          </span>
          {isCaptain && (
            <span style={{ fontSize: 9, background: COLORS.accent, color: "#0A0A0B", borderRadius: 2, padding: "1px 4px", fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.04em", marginLeft: "auto" }}>
              CAPTAIN
            </span>
          )}
        </div>

        <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 8, lineHeight: 1.2 }}>{player.name}</p>

        {/* Normal mode: price + kills */}
        {!isViewMode && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 11, color: COLORS.muted }}>⚡ {player.totalKills} kills</span>
            <span style={{ fontSize: 13, fontFamily: FONTS.heading, fontWeight: 700, color: COLORS.accent }}>{player.price} pts</span>
          </div>
        )}

        {/* View mode: total points + expand */}
        {isViewMode && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, color: COLORS.muted }}>Total pts</span>
              <span style={{ fontSize: 15, fontFamily: FONTS.heading, fontWeight: 700, color: isCaptain ? COLORS.accent : COLORS.text }}>
                {isCaptain ? (scores?.total || 0) * 2 : scores?.total || 0}
                {isCaptain && <span style={{ fontSize: 10, color: COLORS.accent }}> ×2</span>}
              </span>
            </div>

            {/* Expanded breakdown */}
            {expanded && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${COLORS.border}` }}>
                <StatRow label="Kill pts"  value={scores?.kills || 0}  color={COLORS.success} />
                <StatRow label="Pos pts"   value={scores?.posPts || 0} color={COLORS.accent} />
                <StatRow label="Price"     value={`${player.price} pts`} color={COLORS.muted} />
                {isCaptain && <StatRow label="Captain bonus" value="×2 multiplier" color={COLORS.accent} />}
              </div>
            )}

            <p style={{ fontSize: 10, color: COLORS.muted, marginTop: 6, textAlign: "center" }}>
              {expanded ? "tap to collapse ▲" : "tap for breakdown ▼"}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function StatRow({ label, value, color }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
      <span style={{ fontSize: 11, color: COLORS.muted }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 600, color: color || COLORS.text }}>{value}</span>
    </div>
  );
}
