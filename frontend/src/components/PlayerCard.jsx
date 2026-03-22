import { useState } from "react";
import { COLORS, FONTS } from "../constants/theme";

const isMobile = () => window.matchMedia("(max-width: 640px)").matches;

export default function PlayerCard({
  player,
  selected,
  isCaptain,
  captain,
  disabled,
  locked,         // true when team is saved and not in edit mode
  onToggle,
  onSetCaptain,
  registrationOpen,
  scores,
}) {
  const [hovered,  setHovered]  = useState(false);
  const [expanded, setExpanded] = useState(false);
  const team       = player.teamId;
  const isViewMode = registrationOpen === false;
  const pid        = player._id.toString();
  const mobile     = isMobile();

  const canBeCaptain  = selected && !isViewMode && !locked && (!captain || isCaptain);
  const showCrownHint = !mobile && hovered && canBeCaptain && !isCaptain;

  const handleClick = (e) => {
    if (e.target.closest("[data-crown]"))       return;
    if (e.target.closest("[data-captain-btn]")) return;
    if (isViewMode) { setExpanded(x => !x); return; }
    if (locked) return;  // no interaction when locked
    if (!disabled) onToggle(pid);
  };

  const borderColor = isCaptain
    ? COLORS.accent
    : selected   ? COLORS.accent + "55"
    : disabled   ? COLORS.border + "55"
    : hovered    ? COLORS.accent + "66"
    : COLORS.border;

  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => !mobile && setHovered(true)}
      onMouseLeave={() => !mobile && setHovered(false)}
      style={{
        background:   isCaptain ? COLORS.accent + "1A" : selected ? COLORS.accent + "0A" : COLORS.card,
        border:       `1px solid ${borderColor}`,
        borderRadius: 10,
        overflow:     "hidden",
        cursor:       locked ? "default" : disabled && !isViewMode ? "not-allowed" : "pointer",
        opacity:      disabled && !selected && !isViewMode ? 0.4 : 1,
        transition:   "all 0.15s",
        position:     "relative",
      }}
    >
      {/* Logo banner */}
      <div style={{
        background:     team?.color + "1A",
        borderBottom:   `1px solid ${team?.color + "2A"}`,
        height:         100,
        display:        "flex",
        alignItems:     "center",
        justifyContent: "center",
        position:       "relative",
        overflow:       "hidden",
      }}>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${team?.color}22, transparent)` }} />

        {team?.logoUrl ? (
          <img src={team.logoUrl} alt={team.short}
            style={{ height: 60, width: 60, objectFit: "contain", position: "relative", zIndex: 1 }}
            onError={e => { e.target.style.display = "none"; }} />
        ) : (
          <div style={{ width: 60, height: 60, borderRadius: 8, background: team?.color + "33", border: `1px solid ${team?.color + "55"}`, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", zIndex: 1 }}>
            <span style={{ fontSize: 18, color: team?.color, fontFamily: FONTS.heading, fontWeight: 700 }}>{team?.short}</span>
          </div>
        )}

        {/* Desktop hover crown */}
        {(isCaptain || showCrownHint) && (
          <div
            data-crown="true"
            onClick={e => { e.stopPropagation(); if (!isViewMode && onSetCaptain) onSetCaptain(isCaptain ? null : pid); }}
            title={isCaptain ? "Remove captain" : "Set as captain (2× points)"}
            style={{ position: "absolute", top: 7, left: 8, fontSize: 22, cursor: "pointer", filter: isCaptain ? "drop-shadow(0 0 6px rgba(245,199,35,0.9))" : "grayscale(1) opacity(0.5)", transition: "filter 0.2s", zIndex: 2, userSelect: "none" }}
          >
            👑
          </div>
        )}

        {/* Mobile: always show crown if captain */}
        {mobile && isCaptain && (
          <div style={{ position: "absolute", top: 7, left: 8, fontSize: 22, zIndex: 2 }}>👑</div>
        )}

        {/* Checkmark */}
        {selected && !isCaptain && (
          <div style={{ position: "absolute", top: 7, right: 8, width: 20, height: 20, borderRadius: "50%", background: COLORS.accent, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2 }}>
            <span style={{ color: "#0A0A0B", fontSize: 10, fontWeight: 700 }}>✓</span>
          </div>
        )}
      </div>

      {/* Card body */}
      <div style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 5 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: team?.color, flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: team?.color, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.06em" }}>{team?.short}</span>
          {isCaptain && (
            <span style={{ fontSize: 9, background: COLORS.accent, color: "#0A0A0B", borderRadius: 2, padding: "1px 5px", fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.04em", marginLeft: "auto" }}>
              CAPTAIN
            </span>
          )}
        </div>

        <p style={{ fontWeight: 700, fontSize: 17, marginBottom: 8, lineHeight: 1.2 }}>{player.name}</p>

        {/* Build mode */}
        {!isViewMode && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <div style={{ display: "flex", gap: 10 }}>
                <span style={{ fontSize: 12, color: COLORS.success }}>⚡ {scores?.finishes ?? player.totalFinishes}</span>
                <span style={{ fontSize: 12, color: COLORS.accent }}>🏆 {scores?.placement ?? 0}</span>
              </div>
              <span style={{ fontSize: 14, fontFamily: FONTS.heading, fontWeight: 700, color: COLORS.accent }}>{player.price} BP</span>
            </div>

            {/* Mobile captain button */}
            {mobile && canBeCaptain && (
              <button
                data-captain-btn="true"
                onClick={e => { e.stopPropagation(); if (onSetCaptain) onSetCaptain(isCaptain ? null : pid); }}
                style={{
                  marginTop: 8, width: "100%", padding: "7px 0", borderRadius: 5,
                  border: `1px solid ${isCaptain ? COLORS.accent : COLORS.border}`,
                  background: isCaptain ? COLORS.accent + "22" : "transparent",
                  color: isCaptain ? COLORS.accent : COLORS.muted,
                  fontFamily: FONTS.heading, fontWeight: 700, fontSize: 12,
                  letterSpacing: "0.06em", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                  transition: "all 0.15s",
                }}
              >
                👑 {isCaptain ? "REMOVE CAPTAIN" : "SET AS CAPTAIN"}
              </button>
            )}
          </>
        )}

        {/* View mode */}
        {isViewMode && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: COLORS.muted }}>Fantasy pts</span>
              <span style={{ fontSize: 17, fontFamily: FONTS.heading, fontWeight: 700, color: isCaptain ? COLORS.accent : COLORS.text }}>
                {isCaptain ? (scores?.total || 0) * 2 : scores?.total || 0}
                {isCaptain && <span style={{ fontSize: 11, color: COLORS.accent }}> ×2</span>}
              </span>
            </div>
            {expanded && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${COLORS.border}` }}>
                <StatRow icon="⚡" label="Finishes"  value={scores?.finishes  || 0} color={COLORS.success} />
                <StatRow icon="🏆" label="Placement" value={scores?.placement || 0} color={COLORS.accent} />
                {(scores?.penalty || 0) < 0 && <StatRow icon="⚠️" label="0-finish penalty" value={scores.penalty} color={COLORS.danger} />}
                <StatRow icon="💰" label="Price"     value={`${player.price} BP`}   color={COLORS.muted} />
                {isCaptain && <StatRow icon="👑" label="Captain bonus" value="×2"   color={COLORS.accent} />}
              </div>
            )}
            <p style={{ fontSize: 10, color: COLORS.muted, marginTop: 8, textAlign: "center" }}>
              {expanded ? "▲ collapse" : "▼ breakdown"}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function StatRow({ icon, label, value, color }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
      <span style={{ fontSize: 12, color: COLORS.muted, display: "flex", alignItems: "center", gap: 5 }}>
        {icon && <span style={{ fontSize: 12 }}>{icon}</span>}
        {label}
      </span>
      <span style={{ fontSize: 13, fontWeight: 700, color: color || COLORS.text }}>{value}</span>
    </div>
  );
}
