import { COLORS, LINKS } from "../constants/theme";

const PLACEMENT_ROWS = [
  ["1st","5"],["2nd","4"],["3–4th","3"],
  ["5–8th","2"],["9–12th","1"],["13–16th","0"],
];

const mq = `
  .home-hero-title  { font-size: 56px; }
  .home-feature-grid { grid-template-columns: repeat(4,1fr); }
  .home-scoring-grid { grid-template-columns: 1fr 1fr; }
  .home-wrap         { padding: 60px 20px; }

  @media (max-width: 900px) {
    .home-feature-grid { grid-template-columns: repeat(2,1fr) !important; }
  }
  @media (max-width: 640px) {
    .home-hero-title   { font-size: 34px !important; }
    .home-feature-grid { grid-template-columns: repeat(2,1fr) !important; }
    .home-scoring-grid { grid-template-columns: 1fr !important; }
    .home-wrap         { padding: 36px 16px !important; }
    .home-hero-section { margin-bottom: 40px !important; }
    .home-footer-link  { width: 100%; justify-content: center; box-sizing: border-box; }
  }
`;

export default function HomePage({ setPage, settings }) {
  return (
    <>
      <style>{mq}</style>
      <div className="home-wrap" style={{ maxWidth: 1100, margin: "0 auto" }}>

        {/* Hero */}
        <div className="home-hero-section" style={{ textAlign: "center", marginBottom: 64 }}>
          <div style={{ display: "inline-block", background: COLORS.purple + "33", border: `1px solid ${COLORS.purpleLight}`, borderRadius: 2, padding: "4px 14px", marginBottom: 24 }}>
            <span className="tag" style={{ color: COLORS.accent }}>
              {settings?.tournamentName || "BGMI ESPORTS CIRCUIT 2025"}
            </span>
          </div>

          <h1 className="heading home-hero-title" style={{ fontWeight: 700, lineHeight: 1.1, marginBottom: 16 }}>
            BUILD YOUR<br /><span style={{ color: COLORS.accent }}>FANTASY SQUAD</span>
          </h1>
          <p style={{ color: COLORS.muted, fontSize: 16, maxWidth: 480, margin: "0 auto 32px", lineHeight: 1.6 }}>
            Pick 11 players from 16 competing teams. Earn points from finishes and match placements. Rise to the top.
          </p>

          {settings?.registrationOpen === false ? (
            <div style={{ display: "inline-block", background: COLORS.danger + "18", border: `1px solid ${COLORS.danger}`, borderRadius: 4, padding: "10px 24px" }}>
              <p style={{ color: COLORS.danger, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.06em" }}>
                TEAM REGISTRATION IS CLOSED
              </p>
            </div>
          ) : (
            <button className="btn-accent" style={{ fontSize: 16, padding: "12px 32px" }} onClick={() => setPage("team")}>
              BUILD MY TEAM →
            </button>
          )}
        </div>

        {/* Feature cards */}
        <div
          className="home-feature-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 20,
            marginBottom: 48,
            maxWidth: 900,
            marginLeft: "auto",
            marginRight: "auto"
          }}
        >
          {[
            { icon: "◈", title: "11 Players", desc: "Max 2 from the same team" },
            { icon: "◈", title: "100 BP Budget", desc: "Each player has a price — choose wisely" },
            { icon: "👑", title: "Pick a Captain", desc: "One player earns 2× points — choose wisely" },
          ].map(c => (
            <div
              key={c.title}
              style={{
                background: COLORS.card,
                border: `1px solid ${
                  c.title === "Pick a Captain" ? COLORS.accent + "55" : COLORS.border
                }`,
                borderRadius: 8,
                padding: "28px 22px",
                textAlign: "center"
              }}
            >
              <span
                style={{
                  color: COLORS.accent,
                  fontSize: 24,
                  display: "block",
                  marginBottom: 14
                }}
              >
                {c.icon}
              </span>
              <p
                className="heading"
                style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}
              >
                {c.title}
              </p>
              <p style={{ color: COLORS.muted, fontSize: 14, lineHeight: 1.5 }}>
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Scoring system */}
        <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: 24 }}>
          <p className="heading" style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: COLORS.muted, letterSpacing: "0.08em" }}>SCORING SYSTEM</p>
          <div className="home-scoring-grid" style={{ display: "grid", gap: 20 }}>

            {/* Finish tiers */}
            <div>
              <p style={{ fontSize: 13, color: COLORS.muted, marginBottom: 10 }}>⚡ FINISH POINTS (total across all matches)</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 6 }}>
                {[["0–5","5"],["6–10","10"],["11–15","15"],["16–20","20"],["21–25","25"],["26–30","30"],["31+","35"]].map(([range, pts]) => (
                  <div key={range} style={{ background: COLORS.surface, borderRadius: 4, padding: "7px 6px", textAlign: "center" }}>
                    <p style={{ fontSize: 11, color: COLORS.muted }}>{range}</p>
                    <p style={{ fontSize: 15, fontWeight: 700, color: COLORS.accent }}>{pts} pts</p>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12, color: COLORS.muted, marginTop: 8 }}>Points awarded based on the tier your total finishes fall in.</p>
              <p style={{ fontSize: 13, color: COLORS.accent, marginTop: 8 }}>👑 Captain earns <strong>2× total points</strong></p>
            </div>

            {/* Placement */}
            <div>
              <p style={{ fontSize: 13, color: COLORS.muted, marginBottom: 10 }}>🏆 PLACEMENT POINTS (per match)</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
                {PLACEMENT_ROWS.map(([pos, pts]) => (
                  <div key={pos} style={{ background: COLORS.surface, borderRadius: 4, padding: "6px 8px", textAlign: "center" }}>
                    <p style={{ fontSize: 11, color: COLORS.muted }}>{pos}</p>
                    <p style={{ fontSize: 16, fontWeight: 700, color: pts === "0" ? COLORS.muted : COLORS.accent }}>{pts} pts</p>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12, color: COLORS.muted, marginTop: 8 }}>Placement points are awarded for every match played.</p>
            </div>

          </div>
        </div>

        {/* Footer links */}
        <div style={{ marginTop: 48, paddingTop: 32, borderTop: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          <a
            href={LINKS.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="home-footer-link"
            style={{ display: "flex", alignItems: "center", gap: 8, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "11px 20px", textDecoration: "none", color: COLORS.text, fontSize: 14, fontWeight: 500, transition: "border-color 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "#E1306C"}
            onMouseLeave={e => e.currentTarget.style.borderColor = COLORS.border}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E1306C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
            </svg>
            Follow on Instagram
          </a>

          <a
            href={LINKS.broadcast}
            target="_blank"
            rel="noopener noreferrer"
            className="home-footer-link"
            style={{ display: "flex", alignItems: "center", gap: 8, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "11px 20px", textDecoration: "none", color: COLORS.text, fontSize: 14, fontWeight: 500, transition: "border-color 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "#E1306C"}
            onMouseLeave={e => e.currentTarget.style.borderColor = COLORS.border}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E1306C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.06 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21 16z"/>
            </svg>
            Join Broadcast Channel
          </a>
        </div>

        {/* Disclaimer */}
        <p style={{ marginTop: 28, textAlign: "center", fontSize: 12, color: COLORS.muted, lineHeight: 1.6, maxWidth: 640, margin: "28px auto 0" }}>
          This is an unofficial fan-made fantasy platform, not affiliated with Krafton Inc. or any esports organisation. BGMI and all related marks are property of Krafton Inc. Team names and player identities belong to their respective owners. This platform does not promote betting, gambling, or real-money fantasy gaming — it is purely a free-to-play game made for fun and community engagement.
        </p>

      </div>
    </>
  );
}