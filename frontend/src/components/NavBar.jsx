import { COLORS, FONTS } from "../constants/theme";

const TABS  = ["home", "team", "stats", "leaderboard"];
const ICONS = { home: "⌂", team: "◈", stats: "▲", leaderboard: "≡" };

const mq = `
  .nav-tabs-top    { display: flex; }
  .nav-tabs-bottom { display: none; }
  .nav-user        { display: flex; }

  @media (max-width: 640px) {
    .nav-tabs-top    { display: none; }
    .nav-tabs-bottom { display: flex; }
    .nav-user        { display: none; }
    .nav-logo-text   { font-size: 16px !important; }
  }
`;

export default function NavBar({ page, setPage, username, registrationOpen }) {
  return (
    <>
      <style>{mq}</style>

      {/* Top bar */}
      <nav style={{ background: COLORS.surface, borderBottom: `2px solid ${COLORS.accent}44`, position: "sticky", top: 0, zIndex: 100, boxShadow: `0 2px 20px rgba(91,59,181,0.3)` }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 16px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 52 }}>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: COLORS.accent, fontSize: 18 }}>◈</span>
            <span className="heading nav-logo-text" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0.08em" }}>
              BGMI <span style={{ color: COLORS.accent }}>FANTASY</span>
            </span>
            {registrationOpen === false && (
              <span className="tag" style={{ background: COLORS.danger + "22", color: COLORS.danger, marginLeft: 4, fontSize: 10 }}>CLOSED</span>
            )}
          </div>

          <div className="nav-tabs-top" style={{ gap: 4 }}>
            {TABS.map(tab => (
              <button key={tab} onClick={() => setPage(tab)} style={{
                background:   page === tab ? COLORS.accent + "18" : "transparent",
                color:        page === tab ? COLORS.accent : COLORS.muted,
                border:       "none",
                borderBottom: page === tab ? `2px solid ${COLORS.accent}` : "2px solid transparent",
                padding: "8px 16px", borderRadius: 4, cursor: "pointer",
                fontFamily: FONTS.heading, fontWeight: 600, fontSize: 13,
                letterSpacing: "0.06em", display: "flex", alignItems: "center",
                gap: 6, transition: "all 0.15s",
              }}>
                <span style={{ fontSize: 12 }}>{ICONS[tab]}</span>
                {tab.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="nav-user" style={{ alignItems: "center", gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%",
              background: COLORS.accent + "22", border: `1px solid ${COLORS.accent}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: COLORS.accent, fontFamily: FONTS.heading, fontWeight: 700, fontSize: 12,
            }}>
              {username?.[0]?.toUpperCase() ?? "?"}
            </div>
            <span style={{ fontSize: 13, color: COLORS.muted }}>{username}</span>
          </div>

        </div>
      </nav>

      {/* Mobile bottom tab bar */}
      <div className="nav-tabs-bottom" style={{
        position: "fixed", bottom: 0, left: 0, right: 0,
        background: COLORS.surface, borderTop: `2px solid ${COLORS.accent}44`,
        zIndex: 100, justifyContent: "space-around", alignItems: "center",
        height: 60, padding: "0 4px",
      }}>
        {TABS.map(tab => (
          <button key={tab} onClick={() => setPage(tab)} style={{
            flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", gap: 3, background: "transparent", border: "none",
            color: page === tab ? COLORS.accent : COLORS.muted,
            cursor: "pointer", padding: "6px 0", transition: "color 0.15s",
          }}>
            <span style={{ fontSize: 18 }}>{ICONS[tab]}</span>
            <span style={{ fontSize: 9, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.06em" }}>
              {tab.toUpperCase()}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
