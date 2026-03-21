import { useState, useEffect, useMemo } from "react";
import { getPlayers, getMyTeam, saveTeam, getScores } from "../utils/api";
import { canAddPlayer } from "../utils/scoring";
import PlayerCard from "../components/PlayerCard";
import { COLORS, FONTS } from "../constants/theme";

const mq = `
  .tb-grid { grid-template-columns: repeat(4, 1fr); }
  .tb-topbar { flex-direction: row; align-items: center; }
  .tb-bp-label { font-size: 28px; }

  @media (max-width: 900px) {
    .tb-grid { grid-template-columns: repeat(3, 1fr) !important; }
  }
  @media (max-width: 600px) {
    .tb-grid { grid-template-columns: repeat(2, 1fr) !important; }
    .tb-topbar { flex-direction: column; align-items: stretch; gap: 10px !important; }
    .tb-bp-label { font-size: 22px !important; }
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

  const toggle = (pid) => {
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
    // Validate before saving
    if (myTeam.length !== 11) { setSubmitError(`Need ${11 - myTeam.length} more player${11 - myTeam.length !== 1 ? "s" : ""}`); return; }
    if (!captain)              { setSubmitError("Select a captain first"); return; }
    setSaving(true);
    try {
      await saveTeam(myTeam, captain);
      setSaved(true);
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
    const base  = scores[pid] || 0;
    const p     = players.find(x => x._id.toString() === pid);
    const kills = p?.totalKills || 0;
    return { kills, posPts: Math.max(0, base - kills), total: base };
  };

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
    return (
      <>
        <style>{mq}</style>
        <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 20px" }}>
          <h2 className="heading" style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>MY SQUAD</h2>
          <p style={{ color: COLORS.muted, fontSize: 13, marginBottom: 20 }}>Tap a player card to see their points breakdown</p>
          <div className="tb-grid" style={{ display: "grid", gap: 16 }}>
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
      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 20px" }}>

        {/* Top bar: title + BP left + submit */}
        <div className="tb-topbar" style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 28 }}>
          <div>
            <h2 className="heading" style={{ fontSize: 22, fontWeight: 700 }}>
              MY SQUAD
              {saved && <span className="tag" style={{ background: COLORS.success + "22", color: COLORS.success, marginLeft: 10 }}>SAVED</span>}
            </h2>
            <p style={{ fontSize: 13, color: COLORS.muted, marginTop: 3 }}>{myTeam.length}/11 players selected</p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* BP left display */}
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 11, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 2 }}>BP LEFT</p>
              <p className="tb-bp-label heading" style={{ fontWeight: 700, color: budgetLeft < 10 ? COLORS.danger : COLORS.accent, lineHeight: 1 }}>
                {budgetLeft}<span style={{ fontSize: 14, color: COLORS.muted }}> / 100</span>
              </p>
            </div>

            {/* Submit button */}
            <div style={{ textAlign: "center" }}>
              <button
                onClick={handleSave}
                disabled={!submitState.ok || saving}
                style={{
                  background:  submitState.ok ? COLORS.accent : COLORS.surface,
                  color:       submitState.ok ? "#0A0A0B" : COLORS.muted,
                  border:      `1px solid ${submitState.ok ? COLORS.accent : COLORS.border}`,
                  borderRadius: 6,
                  padding:     "12px 24px",
                  fontFamily:  FONTS.heading,
                  fontWeight:  700,
                  fontSize:    13,
                  letterSpacing: "0.05em",
                  cursor:      submitState.ok ? "pointer" : "not-allowed",
                  transition:  "all 0.15s",
                  whiteSpace:  "nowrap",
                  minWidth:    180,
                }}
              >
                {saving ? "SAVING..." : submitState.label}
              </button>
              {submitError && (
                <p style={{ fontSize: 11, color: COLORS.danger, marginTop: 5, maxWidth: 180 }}>{submitError}</p>
              )}
            </div>
          </div>
        </div>

        {/* Player grid */}
        <div className="tb-grid" style={{ display: "grid", gap: 16, marginBottom: 20 }}>
          {selectedPlayers.map(p => (
            <PlayerCard
              key={p._id}
              player={p}
              selected
              isCaptain={captain === p._id.toString()}
              disabled={false}
              onToggle={toggle}
              onSetCaptain={(pid) => { setCaptain(pid); setSaved(false); }}
              captain={captain}
              registrationOpen={registrationOpen}
            />
          ))}

          {/* Empty slots */}
          {Array.from({ length: 11 - myTeam.length }).map((_, i) => (
            <div
              key={`empty-${i}`}
              onClick={() => setShowPicker(true)}
              style={{
                background:     COLORS.card,
                border:         `1.5px dashed ${COLORS.border}`,
                borderRadius:   10,
                minHeight:      180,
                display:        "flex",
                flexDirection:  "column",
                alignItems:     "center",
                justifyContent: "center",
                cursor:         "pointer",
                gap:            10,
                transition:     "border-color 0.15s, background 0.15s",
              }}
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

        {/* Browse button */}
        {myTeam.length < 11 && (
          <button className="btn-ghost" style={{ width: "100%", padding: "12px", fontSize: 13 }} onClick={() => setShowPicker(true)}>
            + BROWSE ALL PLAYERS
          </button>
        )}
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

// ── Player Picker Modal ───────────────────────────────────────────────────────
function PlayerPicker({ players, allPlayers, teams, myTeam, budgetUsed, filter, setFilter, search, setSearch, sort, setSort, onToggle, onClose }) {
  const budgetLeft = 100 - budgetUsed;

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 300 }} />
      <div style={{
        position: "fixed", top: "4vh", left: "50%", transform: "translateX(-50%)",
        width: "min(680px, 96vw)", maxHeight: "92vh",
        background: COLORS.surface, border: `1px solid ${COLORS.border}`,
        borderRadius: 10, zIndex: 301, display: "flex", flexDirection: "column",
        animation: "fadeUp 0.18s ease",
      }}>
        <style>{`@keyframes fadeUp { from { opacity:0; transform:translateX(-50%) translateY(14px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }`}</style>

        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <input type="text" placeholder="Search player..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ flex: 1, fontSize: 14, padding: "9px 12px" }} autoFocus />
            <select value={sort} onChange={e => setSort(e.target.value)} style={{ width: 130, fontSize: 13, padding: "9px 10px" }}>
              <option value="name">By Name</option>
              <option value="price">By Price</option>
            </select>
            <button onClick={onClose} style={{ background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.muted, width: 34, height: 34, borderRadius: 4, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>×</button>
          </div>

          {/* Team filters */}
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            <FilterPill label="ALL" active={filter === "all"} onClick={() => setFilter("all")} color={COLORS.accent} />
            {teams.map(t => (
              <FilterPill key={t._id} label={t.short} active={filter === t._id} onClick={() => setFilter(t._id)} color={t.color} />
            ))}
          </div>
        </div>

        {/* Budget bar */}
        <div style={{ padding: "10px 20px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 12, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 700, letterSpacing: "0.06em", whiteSpace: "nowrap" }}>
            {budgetLeft} BP LEFT
          </span>
          <div style={{ flex: 1, height: 5, background: COLORS.card, borderRadius: 3, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${budgetUsed}%`, background: budgetUsed > 90 ? COLORS.danger : COLORS.accent, borderRadius: 3, transition: "width 0.3s" }} />
          </div>
          <span style={{ fontSize: 12, color: COLORS.muted, whiteSpace: "nowrap" }}>{myTeam.length}/11</span>
        </div>

        {/* Player list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "10px 20px" }}>
          {players.map(p => {
            const pid      = p._id.toString();
            const selected = myTeam.includes(pid);
            const { ok }   = canAddPlayer(p, myTeam, allPlayers);
            const disabled = !selected && !ok;
            return (
              <div key={pid} onClick={() => !disabled && onToggle(pid)} style={{
                display: "flex", alignItems: "center", gap: 12,
                background: selected ? COLORS.accent + "12" : COLORS.card,
                border: `1px solid ${selected ? COLORS.accent + "44" : COLORS.border}`,
                borderRadius: 6, padding: "10px 14px", marginBottom: 6,
                cursor: disabled ? "not-allowed" : "pointer",
                opacity: disabled ? 0.4 : 1, transition: "all 0.12s",
              }}>
                <div style={{ width: 34, height: 34, borderRadius: 5, background: p.teamId?.color + "22", border: `1px solid ${p.teamId?.color + "44"}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                  {p.teamId?.logoUrl
                    ? <img src={p.teamId.logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    : <span style={{ fontSize: 9, color: p.teamId?.color, fontFamily: FONTS.heading, fontWeight: 700 }}>{p.teamId?.short}</span>
                  }
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 600, fontSize: 15 }}>{p.name}</p>
                  <p style={{ fontSize: 11, color: p.teamId?.color }}>{p.teamId?.short}</p>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <p style={{ fontSize: 14, fontFamily: FONTS.heading, fontWeight: 700, color: COLORS.accent }}>{p.price} BP</p>
                  <p style={{ fontSize: 11, color: COLORS.muted }}>⚡ {p.totalKills} kills</p>
                </div>
                {selected
                  ? <div style={{ width: 22, height: 22, borderRadius: "50%", background: COLORS.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><span style={{ color: "#0A0A0B", fontSize: 11, fontWeight: 700 }}>✓</span></div>
                  : <div style={{ width: 22, height: 22, borderRadius: "50%", border: `1px solid ${disabled ? COLORS.border : COLORS.muted}`, flexShrink: 0 }} />
                }
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ padding: "12px 20px", borderTop: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, color: COLORS.muted }}>{myTeam.length}/11 selected</span>
          <button className="btn-accent" style={{ padding: "9px 28px", fontSize: 13 }} onClick={onClose}>DONE</button>
        </div>
      </div>
    </>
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
