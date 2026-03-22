import { useState, useEffect, useMemo } from "react";
import { getPlayers, getMyTeam, saveTeam, getScores } from "../utils/api";
import { canAddPlayer } from "../utils/scoring";
import PlayerCard from "../components/PlayerCard";
import { COLORS, FONTS } from "../constants/theme";

const mq = `
  .tb-outer      { display: grid; grid-template-columns: 1fr 220px; gap: 24px; align-items: start; }
  .tb-rules      { display: block; }
  .tb-grid       { grid-template-columns: repeat(4, 1fr); }
  .tb-topbar     { flex-direction: row; align-items: center; }
  .tb-bp-label   { font-size: 28px; }
  .tb-stats-row  { flex-direction: row; gap: 20px; }
  .tb-submit-btn { min-width: 180px; }

  @media (max-width: 1100px) {
    .tb-outer  { grid-template-columns: 1fr 200px; }
    .tb-grid   { grid-template-columns: repeat(3, 1fr) !important; }
  }
  @media (max-width: 768px) {
    .tb-outer      { grid-template-columns: 1fr; }
    .tb-rules      { display: none; }
    .tb-grid       { grid-template-columns: repeat(2, 1fr) !important; }
    .tb-topbar     { flex-direction: column; align-items: stretch; gap: 10px !important; }
    .tb-bp-label   { font-size: 20px !important; }
    .tb-stats-row  { flex-direction: row; gap: 12px; justify-content: space-between; }
    .tb-submit-btn { min-width: unset !important; width: 100%; }
  }
`;

export default function TeamBuilder({ registrationOpen }) {
  const [players,      setPlayers]      = useState([]);
  const [teams,        setTeams]        = useState([]);
  const [myTeam,       setMyTeam]       = useState([]);
  const [captain,      setCaptain]      = useState(null);
  const [scores,       setScores]       = useState({});
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [saved,        setSaved]        = useState(false);
  const [submitError,  setSubmitError]  = useState("");
  const [showPicker,   setShowPicker]   = useState(false);
  const [pickerFilter, setPickerFilter] = useState("all");
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerSort,   setPickerSort]   = useState("name");

  useEffect(() => {
    Promise.all([getPlayers(), getMyTeam(), getScores()])
      .then(([pl, me, sc]) => {
        setPlayers(pl);
        setScores(sc || {});
        const teamMap = {};
        pl.forEach(p => { if (p.teamId) teamMap[p.teamId._id] = p.teamId; });
        setTeams(Object.values(teamMap).sort((a, b) => a.short.localeCompare(b.short)));
        if (me.teamSaved && Array.isArray(me.team) && me.team.length > 0) {
          const validIds = new Set(pl.map(p => p._id.toString()));
          const normalized = me.team.map(id => id.toString()).filter(id => validIds.has(id));
          setMyTeam(normalized);
          if (me.captain) setCaptain(me.captain.toString());
          setSaved(true);
        }
      })
      .catch(err => setSubmitError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const [editMode, setEditMode] = useState(false);

  const toggle = (pid) => {
    if (saved && !editMode) return; // locked after save
    const pidStr = pid.toString();
    if (myTeam.includes(pidStr)) {
      setMyTeam(myTeam.filter(id => id !== pidStr));
      if (captain === pidStr) setCaptain(null);
      setSaved(false);
      return;
    }
    const player = players.find(p => p._id.toString() === pidStr);
    if (!player) return;
    const { ok } = canAddPlayer(player, myTeam, players);
    if (ok) { setMyTeam([...myTeam, pidStr]); setSaved(false); }
  };

  const handleSave = async () => {
    setSubmitError("");
    if (myTeam.length !== 11) { setSubmitError(`Need ${11 - myTeam.length} more player${11 - myTeam.length !== 1 ? "s" : ""}`); return; }
    if (!captain)              { setSubmitError("Select a captain first"); return; }
    setSaving(true);
    try {
      await saveTeam(myTeam, captain);
      setSaved(true);
      setEditMode(false);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Validation state for submit button
  const getSubmitState = () => {
    if (myTeam.length < 11) return { ok: false, label: `${11 - myTeam.length} MORE PLAYER${11 - myTeam.length !== 1 ? "S" : ""} NEEDED` };
    if (!captain)           return { ok: false, label: "SELECT A CAPTAIN" };
    return { ok: true, label: saved ? "TEAM SAVED ✓" : "SUBMIT TEAM" };
  };

  const budgetUsed = myTeam.reduce((s, pid) => s + (players.find(p => p._id.toString() === pid)?.price || 0), 0);
  const budgetLeft = 100 - budgetUsed;
  const submitState = getSubmitState();

  // Picker list
  const pickerPlayers = useMemo(() => {
    return players
      .filter(p => {
        if (pickerFilter !== "all" && (p.teamId?._id || p.teamId) !== pickerFilter) return false;
        if (pickerSearch && !p.name.toLowerCase().includes(pickerSearch.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        if (pickerSort === "name")  return a.name.localeCompare(b.name);
        if (pickerSort === "price") return b.price - a.price;
        return 0;
      });
  }, [players, pickerFilter, pickerSearch, pickerSort]);

  const playerScores = (pid) => {
    const sc = scores[pid];
    if (!sc || typeof sc !== "object") return { finishes: 0, placement: 0, penalty: 0, total: 0 };
    return { finishes: sc.finishes, placement: sc.placement, penalty: sc.penalty, total: sc.total };
  };

  // Total fantasy pts for the current squad (with captain 2x)
  const totalFantasyPts = myTeam.reduce((sum, pid) => {
    const sc = scores[pid];
    if (!sc || typeof sc !== "object") return sum;
    return sum + (captain === pid ? sc.total * 2 : sc.total);
  }, 0);

  if (loading) return <Loader />;

  // ── View mode (registration closed) ──────────────────────────────────────────
  if (registrationOpen === false) {
    if (myTeam.length === 0) {
      return (
        <div style={{ maxWidth: 600, margin: "80px auto", textAlign: "center", padding: "0 20px" }}>
          <p style={{ fontSize: 40, marginBottom: 16 }}>🔒</p>
          <h2 className="heading" style={{ fontSize: 28, fontWeight: 700, marginBottom: 12 }}>Registration Closed</h2>
          <p style={{ color: COLORS.muted }}>You didn't save a team before registration closed.</p>
        </div>
      );
    }
    const selectedPlayers = players.filter(p => myTeam.includes(p._id.toString()));
    const viewTotalPts = myTeam.reduce((sum, pid) => {
      const sc = scores[pid];
      if (!sc || typeof sc !== "object") return sum;
      return sum + (captain === pid ? sc.total * 2 : sc.total);
    }, 0);
    return (
      <>
        <style>{mq}</style>
        <div style={{ maxWidth: 1000, margin: "0 auto", padding: "16px 16px 24px" }}>
          {/* View mode header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
            <div>
              <h2 className="heading" style={{ fontSize: 20, fontWeight: 700 }}>MY SQUAD</h2>
              <p style={{ color: COLORS.muted, fontSize: 13, marginTop: 2 }}>Tap a card to see points breakdown</p>
            </div>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: 10, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 1 }}>TOTAL PTS</p>
                <p style={{ fontSize: 24, fontWeight: 700, fontFamily: FONTS.heading, color: viewTotalPts > 0 ? COLORS.success : COLORS.muted, lineHeight: 1 }}>{viewTotalPts}</p>
              </div>
              <div style={{ background: COLORS.danger + "22", border: `1px solid ${COLORS.danger}55`, borderRadius: 4, padding: "6px 14px" }}>
                <p style={{ fontSize: 12, color: COLORS.danger, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.06em" }}>REGISTRATION CLOSED</p>
              </div>
            </div>
          </div>
          <div className="tb-grid" style={{ display: "grid", gap: 12 }}>
            {selectedPlayers.map(p => (
              <PlayerCard key={p._id} player={p} selected isCaptain={captain === p._id.toString()}
                disabled={false} onToggle={() => {}} onSetCaptain={() => {}}
                registrationOpen={false} scores={playerScores(p._id.toString())} />
            ))}
          </div>
        </div>
      </>
    );
  }

  // ── Build mode ────────────────────────────────────────────────────────────────
  const selectedPlayers = players.filter(p => myTeam.includes(p._id.toString()));

  return (
    <>
      <style>{mq}</style>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 20px" }}>

        {/* Top bar */}
        <div className="tb-topbar" style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 28 }}>
          <div>
            <h2 className="heading" style={{ fontSize: 22, fontWeight: 700 }}>
              MY SQUAD
              {saved && <span className="tag" style={{ background: COLORS.success + "22", color: COLORS.success, marginLeft: 10 }}>SAVED</span>}
            </h2>
            <p style={{ fontSize: 13, color: COLORS.muted, marginTop: 3 }}>{myTeam.length}/11 players selected</p>
          </div>

          <div className="tb-stats-row" style={{ display: "flex", alignItems: "center" }}>
            {/* Total fantasy pts */}
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 11, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 2 }}>TOTAL PTS</p>
              <p className="tb-bp-label heading" style={{ fontWeight: 700, color: totalFantasyPts > 0 ? COLORS.success : COLORS.muted, lineHeight: 1 }}>
                {totalFantasyPts}
              </p>
            </div>

            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 11, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 2 }}>BP LEFT</p>
              <p className="tb-bp-label heading" style={{ fontWeight: 700, color: budgetLeft < 10 ? COLORS.danger : COLORS.accent, lineHeight: 1 }}>
                {budgetLeft}<span style={{ fontSize: 14, color: COLORS.muted }}> / 100</span>
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  onClick={handleSave}
                  disabled={!submitState.ok || saving}
                  className="tb-submit-btn"
                  style={{
                    background:   submitState.ok ? COLORS.accent : COLORS.surface,
                    color:        submitState.ok ? "#0A0A0B" : COLORS.muted,
                    border:       `1px solid ${submitState.ok ? COLORS.accent : COLORS.border}`,
                    borderRadius: 6, padding: "12px 24px",
                    fontFamily:   FONTS.heading, fontWeight: 700, fontSize: 13,
                    letterSpacing: "0.05em",
                    cursor:       submitState.ok ? "pointer" : "not-allowed",
                    transition:   "all 0.15s", whiteSpace: "nowrap",
                  }}
                >
                  {saving ? "SAVING..." : submitState.label}
                </button>

                {/* Edit button — only shown after save */}
                {saved && !editMode && (
                  <button
                    onClick={() => setEditMode(true)}
                    title="Edit your team"
                    style={{
                      background:   COLORS.surface,
                      border:       `1px solid ${COLORS.border}`,
                      color:        COLORS.muted,
                      borderRadius: 6,
                      width:        42,
                      height:       42,
                      cursor:       "pointer",
                      fontSize:     18,
                      display:      "flex",
                      alignItems:   "center",
                      justifyContent: "center",
                      transition:   "all 0.15s",
                      flexShrink:   0,
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = COLORS.accent; e.currentTarget.style.color = COLORS.accent; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = COLORS.border; e.currentTarget.style.color = COLORS.muted; }}
                  >
                    ✏️
                  </button>
                )}

                {/* Cancel edit */}
                {editMode && (
                  <button
                    onClick={() => { setEditMode(false); setSaved(true); }}
                    title="Cancel editing"
                    style={{
                      background:   COLORS.surface,
                      border:       `1px solid ${COLORS.danger}`,
                      color:        COLORS.danger,
                      borderRadius: 6,
                      padding:      "0 14px",
                      height:       42,
                      cursor:       "pointer",
                      fontFamily:   FONTS.heading,
                      fontWeight:   700,
                      fontSize:     12,
                      letterSpacing: "0.05em",
                      whiteSpace:   "nowrap",
                    }}
                  >
                    CANCEL
                  </button>
                )}
              </div>

              {editMode && (
                <p style={{ fontSize: 11, color: COLORS.accent, fontFamily: FONTS.heading, fontWeight: 600 }}>
                  ✏️ EDITING MODE — make changes then submit
                </p>
              )}
              {submitError && (
                <p style={{ fontSize: 11, color: COLORS.danger }}>{submitError}</p>
              )}
            </div>
          </div>
        </div>

        {/* Two-column: grid + rules sidebar */}
        <div className="tb-outer">
          {/* Left: player grid */}
          <div>
            <div className="tb-grid" style={{ display: "grid", gap: 16, marginBottom: 20 }}>
              {selectedPlayers.map(p => (
                <PlayerCard
                  key={p._id} player={p} selected
                  isCaptain={captain === p._id.toString()}
                  disabled={false} onToggle={toggle}
                  onSetCaptain={saved && !editMode ? null : (pid) => { setCaptain(pid); setSaved(false); }}
                  captain={captain} registrationOpen={registrationOpen}
                  scores={playerScores(p._id.toString())}
                  locked={saved && !editMode}
                />
              ))}
              {Array.from({ length: 11 - myTeam.length }).map((_, i) => (
                <div key={`empty-${i}`} onClick={() => (!saved || editMode) && setShowPicker(true)} style={{ background: COLORS.card, border: `1.5px dashed ${COLORS.border}`, borderRadius: 10, minHeight: 180, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: saved && !editMode ? "default" : "pointer", gap: 10, transition: "border-color 0.15s, background 0.15s", opacity: saved && !editMode ? 0.4 : 1 }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = COLORS.accent; e.currentTarget.style.background = COLORS.accent + "08"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = COLORS.border; e.currentTarget.style.background = COLORS.card; }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: "50%", border: `1.5px dashed ${COLORS.muted}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontSize: 22, color: COLORS.muted, lineHeight: 1 }}>+</span>
                  </div>
                  <span style={{ fontSize: 12, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 600, letterSpacing: "0.06em" }}>ADD PLAYER</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: rules sidebar (desktop only) */}
          <div className="tb-rules" style={{ position: "sticky", top: 80 }}>
            <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "18px 16px" }}>
              <p className="heading" style={{ fontSize: 14, fontWeight: 700, letterSpacing: "0.08em", color: COLORS.muted, marginBottom: 14 }}>RULES</p>

              <Rule icon="👥" text="Max 2 players from the same team" />
              <Rule icon="💰" text="Total cost must not exceed 100 BP" />
              <Rule icon="👑" text="Hover over a player card to set your captain at the top-left corner" />

              <div style={{ borderTop: `1px solid ${COLORS.border}`, margin: "14px 0" }} />

              <p className="heading" style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.08em", color: COLORS.muted, marginBottom: 10 }}>SCORING</p>

              <Rule icon="🎯" text="1 pt per finish" />
              <Rule icon="⚠️" text="-1 pt for 0 finishes in a match" />
              <Rule icon="👑" text="Captain earns 2× points" />

              <div style={{ borderTop: `1px solid ${COLORS.border}`, margin: "14px 0" }} />

              <p className="heading" style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: COLORS.muted, marginBottom: 8 }}>PLACEMENT</p>
              {[["1st","5 pts"],["2nd","4 pts"],["3–4th","3 pts"],["5–8th","2 pts"],["9–12th","1 pt"],["13–16th","0 pts"]].map(([pos, pts]) => (
                <div key={pos} style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontSize: 12, color: COLORS.muted }}>{pos}</span>
                  <span style={{ fontSize: 12, fontFamily: FONTS.heading, fontWeight: 700, color: pts === "0 pts" ? COLORS.muted : COLORS.accent }}>{pts}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Player picker modal */}
      {showPicker && (
        <PlayerPicker
          players={pickerPlayers}
          allPlayers={players}
          teams={teams}
          myTeam={myTeam}
          budgetUsed={budgetUsed}
          filter={pickerFilter} setFilter={setPickerFilter}
          search={pickerSearch} setSearch={setPickerSearch}
          sort={pickerSort}     setSort={setPickerSort}
          onToggle={toggle}
          onClose={() => setShowPicker(false)}
        />
      )}
    </>
  );
}

// ── Player Picker — detects mobile and renders different UIs ─────────────────
function PlayerPicker({ players, allPlayers, teams, myTeam, budgetUsed, filter, setFilter, search, setSearch, sort, setSort, onToggle, onClose }) {
  const budgetLeft = 100 - budgetUsed;
  // Use matchMedia — more reliable than innerWidth on mobile browsers
  const isMobile   = window.matchMedia("(max-width: 640px)").matches;

  return isMobile
    ? <MobilePicker  players={players} allPlayers={allPlayers} teams={teams} myTeam={myTeam} budgetLeft={budgetLeft} budgetUsed={budgetUsed} onToggle={onToggle} onClose={onClose} />
    : <DesktopPicker players={players} allPlayers={allPlayers} teams={teams} myTeam={myTeam} budgetLeft={budgetLeft} budgetUsed={budgetUsed} filter={filter} setFilter={setFilter} search={search} setSearch={setSearch} sort={sort} setSort={setSort} onToggle={onToggle} onClose={onClose} />;
}

// ── Desktop picker ────────────────────────────────────────────────────────────
function DesktopPicker({ players, allPlayers, teams, myTeam, budgetLeft, budgetUsed, filter, setFilter, search, setSearch, sort, setSort, onToggle, onClose }) {
  const sorted = [...players].sort((a, b) => {
    const aS = myTeam.includes(a._id.toString());
    const bS = myTeam.includes(b._id.toString());
    return aS === bS ? 0 : aS ? 1 : -1;
  });

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 300 }} />
      <div style={{ position: "fixed", top: "2vh", left: "50%", transform: "translateX(-50%)", width: "min(820px, 97vw)", maxHeight: "96vh", background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 12, zIndex: 301, display: "flex", flexDirection: "column", animation: "fadeUp 0.18s ease" }}>
        <style>{`@keyframes fadeUp { from { opacity:0; transform:translateX(-50%) translateY(14px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }`}</style>

        <div style={{ padding: "20px 24px", borderBottom: `1px solid ${COLORS.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
            <input type="text" placeholder="Search player..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, fontSize: 16, padding: "11px 14px" }} autoFocus />
            <select value={sort} onChange={e => setSort(e.target.value)} style={{ width: 150, fontSize: 15, padding: "11px 12px" }}>
              <option value="name">By Name</option>
              <option value="price">By Price</option>
            </select>
            <button onClick={onClose} style={{ background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.muted, width: 40, height: 40, borderRadius: 6, cursor: "pointer", fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>×</button>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <FilterPill label="ALL" active={filter === "all"} onClick={() => setFilter("all")} color={COLORS.accent} />
            {teams.map(t => <FilterPill key={t._id} label={t.short} active={filter === t._id} onClick={() => setFilter(t._id)} color={t.color} />)}
          </div>
        </div>

        <div style={{ padding: "12px 24px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 15, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{budgetLeft} BP LEFT</span>
          <div style={{ flex: 1, height: 6, background: COLORS.card, borderRadius: 3, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${budgetUsed}%`, background: budgetUsed > 90 ? COLORS.danger : COLORS.accent, borderRadius: 3, transition: "width 0.3s" }} />
          </div>
          <span style={{ fontSize: 14, color: COLORS.muted, whiteSpace: "nowrap" }}>{myTeam.length}/11</span>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "12px 24px" }}>
          {sorted.map(p => {
            const pid      = p._id.toString();
            const selected = myTeam.includes(pid);
            const { ok }   = canAddPlayer(p, myTeam, allPlayers);
            const disabled = !selected && !ok;
            return (
              <div key={pid} onClick={() => !disabled && onToggle(pid)} style={{ display: "flex", alignItems: "center", gap: 16, background: selected ? COLORS.accent + "12" : COLORS.card, border: `1px solid ${selected ? COLORS.accent + "44" : COLORS.border}`, borderRadius: 8, padding: "14px 18px", marginBottom: 8, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.4 : 1, transition: "all 0.12s" }}>
                <div style={{ width: 46, height: 46, borderRadius: 7, background: p.teamId?.color + "22", border: `1px solid ${p.teamId?.color + "44"}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                  {p.teamId?.logoUrl ? <img src={p.teamId.logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <span style={{ fontSize: 11, color: p.teamId?.color, fontFamily: FONTS.heading, fontWeight: 700 }}>{p.teamId?.short}</span>}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 700, fontSize: 18 }}>{p.name}</p>
                  <p style={{ fontSize: 13, color: p.teamId?.color, marginTop: 2 }}>{p.teamId?.name}</p>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <p style={{ fontSize: 17, fontFamily: FONTS.heading, fontWeight: 700, color: COLORS.accent }}>{p.price} BP</p>
                  <p style={{ fontSize: 13, color: COLORS.muted, marginTop: 2 }}>⚡ {p.totalFinishes} finishes</p>
                </div>
                {selected
                  ? <div style={{ width: 26, height: 26, borderRadius: "50%", background: COLORS.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><span style={{ color: "#0A0A0B", fontSize: 13, fontWeight: 700 }}>✓</span></div>
                  : <div style={{ width: 26, height: 26, borderRadius: "50%", border: `1px solid ${disabled ? COLORS.border : COLORS.muted}`, flexShrink: 0 }} />
                }
              </div>
            );
          })}
        </div>

        <div style={{ padding: "16px 24px", borderTop: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 15, color: COLORS.muted }}>{myTeam.length}/11 selected</span>
          <button className="btn-accent" style={{ padding: "12px 36px", fontSize: 15 }} onClick={onClose}>DONE</button>
        </div>
      </div>
    </>
  );
}

// ── Mobile picker — team accordion, no autoFocus, DONE always visible ─────────
function MobilePicker({ players, allPlayers, teams, myTeam, budgetLeft, budgetUsed, onToggle, onClose }) {
  const [search,       setSearch]       = useState("");
  const [searchActive, setSearchActive] = useState(false);
  const [expandedTeam, setExpandedTeam] = useState(null);

  const teamPlayers = (teamId) =>
    players
      .filter(p => (p.teamId?._id || p.teamId) === teamId)
      .sort((a, b) => {
        const aS = myTeam.includes(a._id.toString());
        const bS = myTeam.includes(b._id.toString());
        return aS === bS ? 0 : aS ? 1 : -1;
      });

  const filteredTeams = search
    ? teams.filter(t => players.some(p =>
        (p.teamId?._id || p.teamId) === t._id &&
        p.name.toLowerCase().includes(search.toLowerCase())
      ))
    : teams;

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 300 }} />
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, height: "92vh", background: COLORS.surface, borderRadius: "14px 14px 0 0", border: `1px solid ${COLORS.border}`, zIndex: 301, display: "flex", flexDirection: "column", animation: "slideUp 0.2s ease" }}>
        <style>{`@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }`}</style>

        {/* Drag handle */}
        <div style={{ width: 40, height: 4, background: COLORS.border, borderRadius: 2, margin: "12px auto 0", flexShrink: 0 }} />

        {/* Header */}
        <div style={{ padding: "10px 16px 12px", borderBottom: `1px solid ${COLORS.border}`, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <p className="heading" style={{ fontSize: 18, fontWeight: 700 }}>SELECT PLAYERS</p>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 14, fontFamily: FONTS.heading, fontWeight: 700, color: budgetLeft < 10 ? COLORS.danger : COLORS.accent }}>{budgetLeft} BP</span>
              <span style={{ fontSize: 13, color: COLORS.muted }}>{myTeam.length}/11</span>
            </div>
          </div>
          {/* Search: tap to activate, no autoFocus */}
          <input
            type="text"
            placeholder="Search player..."
            value={search}
            readOnly={!searchActive}
            onFocus={() => setSearchActive(true)}
            onChange={e => setSearch(e.target.value)}
            style={{ fontSize: 15, padding: "9px 12px" }}
          />
        </div>

        {/* Budget bar */}
        <div style={{ height: 4, background: COLORS.card, flexShrink: 0 }}>
          <div style={{ height: "100%", width: `${budgetUsed}%`, background: budgetUsed > 90 ? COLORS.danger : COLORS.accent, transition: "width 0.3s" }} />
        </div>

        {/* Team accordion list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 16px 90px" }}>
          {filteredTeams.map(team => {
            const tp     = teamPlayers(team._id);
            const isOpen = expandedTeam === team._id;
            const picked = tp.filter(p => myTeam.includes(p._id.toString())).length;

            return (
              <div key={team._id} style={{ marginBottom: 6 }}>
                {/* Team row */}
                <div onClick={() => setExpandedTeam(isOpen ? null : team._id)} style={{ display: "flex", alignItems: "center", gap: 12, background: isOpen ? team.color + "22" : COLORS.card, border: `1px solid ${isOpen ? team.color + "66" : COLORS.border}`, borderRadius: isOpen ? "8px 8px 0 0" : 8, padding: "12px 14px", cursor: "pointer" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 6, background: team.color + "22", border: `1px solid ${team.color + "44"}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                    {team.logoUrl ? <img src={team.logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <span style={{ fontSize: 10, color: team.color, fontFamily: FONTS.heading, fontWeight: 700 }}>{team.short}</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 700, fontSize: 15 }}>{team.name}</p>
                    <p style={{ fontSize: 12, color: COLORS.muted }}>{picked > 0 ? `${picked} picked` : "4 players"}</p>
                  </div>
                  {picked > 0 && <span className="tag" style={{ background: COLORS.accent + "22", color: COLORS.accent }}>{picked}</span>}
                  <span style={{ color: COLORS.muted, fontSize: 14 }}>{isOpen ? "▲" : "▼"}</span>
                </div>

                {/* Expanded players */}
                {isOpen && (
                  <div style={{ background: COLORS.bg, border: `1px solid ${team.color + "33"}`, borderTop: "none", borderRadius: "0 0 8px 8px" }}>
                    {tp
                      .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()))
                      .map(p => {
                        const pid      = p._id.toString();
                        const selected = myTeam.includes(pid);
                        const { ok }   = canAddPlayer(p, myTeam, allPlayers);
                        const disabled = !selected && !ok;
                        return (
                          <div key={pid} onClick={() => !disabled && onToggle(pid)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 14px", borderBottom: `1px solid ${COLORS.border}33`, background: selected ? COLORS.accent + "10" : "transparent", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.4 : 1 }}>
                            <div style={{ flex: 1 }}>
                              <p style={{ fontWeight: 700, fontSize: 16 }}>{p.name}</p>
                              <p style={{ fontSize: 12, color: team.color, marginTop: 1 }}>{team.name}</p>
                            </div>
                            <div style={{ textAlign: "right", marginRight: 8 }}>
                              <p style={{ fontSize: 15, fontFamily: FONTS.heading, fontWeight: 700, color: COLORS.accent }}>{p.price} BP</p>
                              <p style={{ fontSize: 12, color: COLORS.muted }}>⚡ {p.totalFinishes}</p>
                            </div>
                            {selected
                              ? <div style={{ width: 24, height: 24, borderRadius: "50%", background: COLORS.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><span style={{ color: "#0A0A0B", fontSize: 12, fontWeight: 700 }}>✓</span></div>
                              : <div style={{ width: 24, height: 24, borderRadius: "50%", border: `1px solid ${disabled ? COLORS.border : COLORS.muted}`, flexShrink: 0 }} />
                            }
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* DONE — always visible at bottom */}
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "12px 16px", background: COLORS.surface, borderTop: `1px solid ${COLORS.border}` }}>
          <button className="btn-accent" style={{ width: "100%", padding: "14px", fontSize: 16 }} onClick={onClose}>
            DONE — {myTeam.length}/11 SELECTED
          </button>
        </div>
      </div>
    </>
  );
}

function Rule({ icon, text }) {
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
      <span style={{ fontSize: 13, flexShrink: 0, marginTop: 1 }}>{icon}</span>
      <span style={{ fontSize: 12, color: COLORS.text, lineHeight: 1.5 }}>{text}</span>
    </div>
  );
}

function FilterPill({ label, active, onClick, color }) {
  return (
    <button onClick={onClick} style={{
      background: active ? color + "33" : COLORS.surface,
      color:      active ? color : COLORS.muted,
      border:     `1px solid ${active ? color : COLORS.border}`,
      padding: "4px 10px", borderRadius: 3, cursor: "pointer",
      fontFamily: FONTS.heading, fontWeight: 600, fontSize: 11,
      letterSpacing: "0.05em", transition: "all 0.15s",
    }}>{label}</button>
  );
}

function Loader() {
  return <div style={{ maxWidth: 1000, margin: "80px auto", textAlign: "center" }}><p style={{ color: COLORS.muted }}>Loading players...</p></div>;
}
