import { COLORS, FONTS } from "../constants/theme";

export default function SquadPanel({ myTeam, captain, players, onRemove, onSetCaptain, onSave, saving }) {
  const selected   = players.filter(p => myTeam.includes(p._id.toString()));
  const budgetUsed = selected.reduce((s, p) => s + p.price, 0);
  const budgetLeft = 100 - budgetUsed;
  const isComplete = myTeam.length === 11;
  const hasCaptain = !!captain;
  const canSave    = isComplete && hasCaptain;
  const remaining  = 11 - myTeam.length;

  const teamCounts = {};
  selected.forEach(p => {
    const tid = (p.teamId._id || p.teamId).toString();
    teamCounts[tid] = (teamCounts[tid] || 0) + 1;
  });

  return (
    <div style={{ position: "sticky", top: 76 }}>

      {/* Squad card */}
      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: 20, marginBottom: 12 }}>
        <p className="heading" style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, letterSpacing: "0.06em" }}>YOUR SQUAD</p>

        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <div style={{ textAlign: "center" }}>
            <p style={{ fontSize: 24, fontWeight: 700, color: isComplete ? COLORS.success : COLORS.text }}>
              {myTeam.length}<span style={{ fontSize: 14, color: COLORS.muted }}>/11</span>
            </p>
            <p style={{ fontSize: 11, color: COLORS.muted }}>PLAYERS</p>
          </div>
          <div style={{ textAlign: "center" }}>
            <p style={{ fontSize: 24, fontWeight: 700, color: budgetLeft < 5 ? COLORS.danger : COLORS.accent }}>
              {budgetLeft}
            </p>
            <p style={{ fontSize: 11, color: COLORS.muted }}>PTS LEFT</p>
          </div>
        </div>

        {/* Budget bar */}
        <div style={{ background: COLORS.surface, borderRadius: 4, padding: 2, marginBottom: 16 }}>
          <div style={{ background: `linear-gradient(90deg, ${COLORS.accent}, ${COLORS.accentDim})`, height: 4, width: `${budgetUsed}%`, borderRadius: 4, transition: "width 0.3s" }} />
        </div>

        {/* Player list */}
        <div style={{ minHeight: 200, marginBottom: 12 }}>
          {selected.length === 0 ? (
            <p style={{ color: COLORS.muted, fontSize: 13, textAlign: "center", paddingTop: 40 }}>No players selected yet</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {selected.map(p => {
                const pid      = p._id.toString();
                const isCaptain = captain === pid;
                return (
                  <div key={pid} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isCaptain ? COLORS.accent + "18" : COLORS.surface, borderRadius: 4, padding: "7px 10px", border: `1px solid ${isCaptain ? COLORS.accent + "44" : "transparent"}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: p.teamId?.color }} />
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{p.name}</span>
                      {isCaptain && (
                        <span style={{ fontSize: 9, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.06em", background: COLORS.accent, color: "#0A0A0B", borderRadius: 2, padding: "1px 5px" }}>C</span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: COLORS.accent }}>{p.price}</span>
                      {/* Set/unset captain */}
                      <button
                        onClick={() => onSetCaptain(isCaptain ? null : pid)}
                        title={isCaptain ? "Remove captain" : "Set as captain (2x points)"}
                        style={{ background: isCaptain ? COLORS.accent : "transparent", border: `1px solid ${isCaptain ? COLORS.accent : COLORS.border}`, color: isCaptain ? "#0A0A0B" : COLORS.muted, width: 20, height: 20, borderRadius: 3, cursor: "pointer", fontSize: 9, fontFamily: FONTS.heading, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}
                      >
                        C
                      </button>
                      <button onClick={() => onRemove(pid)} style={{ background: "transparent", border: "none", color: COLORS.muted, cursor: "pointer", fontSize: 15, lineHeight: 1 }}>×</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Captain reminder */}
        {isComplete && !hasCaptain && (
          <div style={{ background: COLORS.accent + "18", border: `1px solid ${COLORS.accent + "44"}`, borderRadius: 4, padding: "8px 12px", marginBottom: 12, textAlign: "center" }}>
            <p style={{ fontSize: 12, color: COLORS.accent, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.04em" }}>
              TAP C TO SET YOUR CAPTAIN (2X POINTS)
            </p>
          </div>
        )}

        {/* CTA */}
        {canSave ? (
          <button className="btn-accent" style={{ width: "100%", padding: "12px" }} onClick={onSave} disabled={saving}>
            {saving ? "SAVING..." : "SAVE TEAM ✓"}
          </button>
        ) : (
          <button disabled style={{ width: "100%", padding: "12px", background: COLORS.border, color: COLORS.muted, border: "none", borderRadius: 4, fontFamily: FONTS.heading, fontWeight: 700, fontSize: 14, letterSpacing: "0.05em", cursor: "not-allowed" }}>
            {!isComplete ? `${remaining} MORE PLAYER${remaining !== 1 ? "S" : ""} NEEDED` : "SELECT A CAPTAIN"}
          </button>
        )}
      </div>

      {/* Team limits */}
      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: 16 }}>
        <p style={{ fontSize: 11, color: COLORS.muted, marginBottom: 10, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.08em" }}>TEAM LIMITS</p>
        {Object.keys(teamCounts).length === 0 ? (
          <p style={{ fontSize: 12, color: COLORS.muted }}>Pick players to see limits</p>
        ) : (
          selected
            .filter((p, i, arr) => arr.findIndex(x => (x.teamId._id || x.teamId).toString() === (p.teamId._id || p.teamId).toString()) === i)
            .map(p => {
              const tid   = (p.teamId._id || p.teamId).toString();
              const count = teamCounts[tid] || 0;
              return (
                <div key={tid} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: p.teamId?.color }}>{p.teamId?.short}</span>
                  <div style={{ display: "flex", gap: 3 }}>
                    {[0, 1].map(i => (
                      <div key={i} style={{ width: 14, height: 14, borderRadius: 2, background: i < count ? p.teamId?.color : COLORS.border }} />
                    ))}
                  </div>
                </div>
              );
            })
        )}
      </div>

    </div>
  );
}
