import { useState, useEffect, useMemo } from "react";
import { getPlayers, getMyTeam, saveTeam, getScores } from "../utils/api";
import { canAddPlayer } from "../utils/scoring";
import PlayerCard  from "../components/PlayerCard";
import SquadPanel  from "../components/SquadPanel";
import { COLORS, FONTS }  from "../constants/theme";

const mq = `
  .tb-layout        { display: grid; grid-template-columns: 1fr 280px; gap: 24px; align-items: start; }
  .tb-squad-desktop { display: block; }
  .tb-mobile-bar    { display: none; }
  .tb-player-grid   { grid-template-columns: repeat(4, 1fr); }

  @media (max-width: 900px) {
    .tb-player-grid   { grid-template-columns: repeat(3, 1fr) !important; }
  }
  @media (max-width: 768px) {
    .tb-layout        { grid-template-columns: 1fr; }
    .tb-squad-desktop { display: none; }
    .tb-mobile-bar    { display: flex; }
    .tb-player-grid   { grid-template-columns: repeat(2, 1fr) !important; }
  }
`;

export default function TeamBuilder({ registrationOpen }) {
  const [players,     setPlayers]     = useState([]);
  const [teams,       setTeams]       = useState([]);
  const [myTeam,      setMyTeam]      = useState([]);
  const [captain,     setCaptain]     = useState(null);
  const [scores,      setScores]      = useState({});
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [saved,       setSaved]       = useState(false);
  const [error,       setError]       = useState("");
  const [showPanel,   setShowPanel]   = useState(false);
  const [showPicker,  setShowPicker]  = useState(false);
  const [pickerFilter, setPickerFilter] = useState("all");
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerSort,   setPickerSort]   = useState("price");

  useEffect(() => {
    Promise.all([getPlayers(), getMyTeam(), getScores()])
      .then(([pl, me, sc]) => {
        setPlayers(pl);
        setScores(sc || {});
        const teamMap = {};
        pl.forEach(p => { if (p.teamId) teamMap[p.teamId._id] = p.teamId; });
        setTeams(Object.values(teamMap));
        if (me.teamSaved && Array.isArray(me.team) && me.team.length > 0) {
          const validIds = new Set(pl.map(p => p._id.toString()));
          const normalized = me.team.map(id => id.toString()).filter(id => validIds.has(id));
          setMyTeam(normalized);
          if (me.captain) setCaptain(me.captain.toString());
          setSaved(true);
        }
      })
      .catch(err => setError(err.message))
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
    if (!captain) { setError("Please select a captain before saving."); return; }
    setSaving(true); setError("");
    try {
      await saveTeam(myTeam, captain);
      setSaved(true);
      setShowPanel(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Picker filtered + sorted list
  const pickerPlayers = useMemo(() => {
    return players
      .filter(p => {
        if (pickerFilter !== "all" && (p.teamId?._id || p.teamId) !== pickerFilter) return false;
        if (pickerSearch && !p.name.toLowerCase().includes(pickerSearch.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        if (pickerSort === "price")  return b.price - a.price;
        if (pickerSort === "kills")  return b.totalKills - a.totalKills;
        if (pickerSort === "points") return (scores[b._id] || 0) - (scores[a._id] || 0);
        return 0;
      });
  }, [players, pickerFilter, pickerSearch, pickerSort, scores]);

  const budgetUsed = myTeam.reduce((s, pid) => s + (players.find(p => p._id.toString() === pid)?.price || 0), 0);
  const canSave    = myTeam.length === 11 && !!captain;

  // Build scores map per player for cards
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
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
            <h2 className="heading" style={{ fontSize: 22, fontWeight: 700 }}>MY SQUAD</h2>
            <span style={{ fontSize: 13, color: COLORS.muted }}>Tap a player to see breakdown</span>
          </div>
          <div className="tb-player-grid" style={{ display: "grid", gap: 10 }}>
            {selectedPlayers.map(p => (
              <PlayerCard
                key={p._id}
                player={p}
                selected={true}
                isCaptain={captain === p._id.toString()}
                disabled={false}
                onToggle={() => {}}
                registrationOpen={false}
                scores={playerScores(p._id.toString())}
              />
            ))}
          </div>
        </div>
      </>
    );
  }

  // ── Build mode (registration open) ───────────────────────────────────────────
  const selectedPlayers = players.filter(p => myTeam.includes(p._id.toString()));

  // Budget header bar
  const BudgetBar = (
    <div style={{
      background: COLORS.card,
      border: `1px solid ${COLORS.border}`,
      borderRadius: 8,
      padding: "14px 20px",
      marginBottom: 20,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span className="heading" style={{ fontSize: 15, fontWeight: 700, color: COLORS.muted, letterSpacing: "0.06em" }}>BUDGET</span>
        <div style={{ width: 120, height: 6, background: COLORS.surface, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(budgetUsed, 100)}%`, background: budgetUsed > 90 ? COLORS.danger : COLORS.accent, borderRadius: 3, transition: "width 0.3s" }} />
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
        <span style={{ fontSize: 26, fontWeight: 700, fontFamily: "'Rajdhani', sans-serif", color: budgetUsed > 95 ? COLORS.danger : COLORS.accent }}>{100 - budgetUsed}</span>
        <span style={{ fontSize: 13, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif" }}>BP left</span>
        <span style={{ fontSize: 12, color: COLORS.muted, marginLeft: 4 }}>/ 100 BP</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 13, color: myTeam.length === 11 ? COLORS.success : COLORS.muted, fontWeight: 600 }}>{myTeam.length}/11</span>
        {captain && <span style={{ fontSize: 14 }}>👑</span>}
      </div>
    </div>
  );

  const squadPanel = (
    <SquadPanel
      myTeam={myTeam}
      captain={captain}
      players={players}
      onRemove={pid => { setMyTeam(myTeam.filter(id => id !== pid.toString())); if (captain === pid) setCaptain(null); setSaved(false); }}
      onSetCaptain={pid => { setCaptain(pid); setSaved(false); }}
      onSave={handleSave}
      saving={saving}
    />
  );

  return (
    <>
      <style>{mq}</style>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>
        {BudgetBar}
        <div className="tb-layout">

          {/* Left: selected players grid + add button */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h2 className="heading" style={{ fontSize: 20, fontWeight: 700 }}>
                MY SQUAD
                {saved && <span className="tag" style={{ background: COLORS.success + "22", color: COLORS.success, marginLeft: 10 }}>SAVED</span>}
              </h2>
              <span style={{ fontSize: 13, color: COLORS.muted }}>{myTeam.length}/11 players</span>
            </div>

            {error && <p style={{ color: COLORS.danger, fontSize: 13, marginBottom: 10 }}>{error}</p>}

            {/* Player grid — shows selected players + empty slots */}
            <div className="tb-player-grid" style={{ display: "grid", gap: 10, marginBottom: 16 }}>
              {selectedPlayers.map(p => (
                <PlayerCard
                  key={p._id}
                  player={p}
                  selected={true}
                  isCaptain={captain === p._id.toString()}
                  disabled={false}
                  onToggle={toggle}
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
                    borderRadius:   8,
                    height:         160,
                    display:        "flex",
                    flexDirection:  "column",
                    alignItems:     "center",
                    justifyContent: "center",
                    cursor:         "pointer",
                    gap:            8,
                    transition:     "border-color 0.15s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = COLORS.accent}
                  onMouseLeave={e => e.currentTarget.style.borderColor = COLORS.border}
                >
                  <div style={{ width: 32, height: 32, borderRadius: "50%", border: `1.5px dashed ${COLORS.muted}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontSize: 18, color: COLORS.muted, lineHeight: 1 }}>+</span>
                  </div>
                  <span style={{ fontSize: 11, color: COLORS.muted, fontFamily: FONTS.heading, fontWeight: 600, letterSpacing: "0.05em" }}>ADD PLAYER</span>
                </div>
              ))}
            </div>

            {/* Add more players button */}
            {myTeam.length < 11 && (
              <button className="btn-ghost" style={{ width: "100%", padding: "10px", fontSize: 13 }} onClick={() => setShowPicker(true)}>
                + BROWSE ALL PLAYERS
              </button>
            )}
          </div>

          {/* Right: squad panel desktop */}
          <div className="tb-squad-desktop">{squadPanel}</div>
        </div>
      </div>

      {/* Mobile floating bar */}
      <div className="tb-mobile-bar" style={{
        position: "fixed", bottom: 60, left: 0, right: 0,
        background: COLORS.card, borderTop: `1px solid ${COLORS.border}`,
        padding: "10px 16px", zIndex: 90,
        alignItems: "center", justifyContent: "space-between", gap: 12,
      }}>
        <button onClick={() => setShowPanel(true)} style={{ display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", cursor: "pointer" }}>
          <div style={{ display: "flex", gap: 3 }}>
            {Array.from({ length: 11 }).map((_, i) => (
              <div key={i} style={{ width: 8, height: 8, borderRadius: 1, background: i < myTeam.length ? COLORS.accent : COLORS.border }} />
            ))}
          </div>
          <span style={{ fontSize: 13, color: COLORS.muted }}>
            <span style={{ color: myTeam.length === 11 ? COLORS.success : COLORS.text, fontWeight: 600 }}>{myTeam.length}</span>/11
            {captain && <span style={{ color: COLORS.accent, marginLeft: 6, fontSize: 11 }}>👑</span>}
          </span>
        </button>
        {canSave ? (
          <button className="btn-accent" style={{ padding: "9px 20px", fontSize: 13 }} onClick={handleSave} disabled={saving}>
            {saving ? "..." : "SAVE TEAM ✓"}
          </button>
        ) : (
          <button className="btn-ghost" style={{ padding: "9px 14px", fontSize: 12 }} onClick={() => setShowPanel(true)}>
            VIEW SQUAD
          </button>
        )}
      </div>

      {/* Mobile squad drawer */}
      {showPanel && (
        <>
          <div onClick={() => setShowPanel(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
          <div style={{ position: "fixed", bottom: 60, left: 0, right: 0, background: COLORS.surface, borderTop: `1px solid ${COLORS.border}`, borderRadius: "12px 12px 0 0", zIndex: 201, maxHeight: "80vh", overflowY: "auto", padding: "16px 16px 20px" }}>
            <div style={{ width: 36, height: 4, background: COLORS.border, borderRadius: 2, margin: "0 auto 16px" }} />
            {squadPanel}
          </div>
        </>
      )}

      {/* Player picker modal */}
      {showPicker && (
        <PlayerPicker
          players={pickerPlayers}
          allPlayers={players}
          teams={teams}
          myTeam={myTeam}
          filter={pickerFilter}
          setFilter={setPickerFilter}
          search={pickerSearch}
          setSearch={setPickerSearch}
          sort={pickerSort}
          setSort={setPickerSort}
          scores={scores}
          onToggle={toggle}
          onClose={() => setShowPicker(false)}
        />
      )}
    </>
  );
}

// ── Player Picker Modal ───────────────────────────────────────────────────────
function PlayerPicker({ players, allPlayers, teams, myTeam, filter, setFilter, search, setSearch, sort, setSort, scores, onToggle, onClose }) {
  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 300 }} />
      <div style={{
        position: "fixed", top: "5vh", left: "50%", transform: "translateX(-50%)",
        width: "min(700px, 96vw)", maxHeight: "90vh",
        background: COLORS.surface, border: `1px solid ${COLORS.border}`,
        borderRadius: 10, zIndex: 301, display: "flex", flexDirection: "column",
        animation: "fadeUp 0.2s ease",
      }}>
        <style>{`@keyframes fadeUp { from { opacity:0; transform: translateX(-50%) translateY(16px); } to { opacity:1; transform: translateX(-50%) translateY(0); } }`}</style>

        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", gap: 12 }}>
          <input
            type="text"
            placeholder="Search player..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, fontSize: 14, padding: "8px 12px" }}
            autoFocus
          />
          <select value={sort} onChange={e => setSort(e.target.value)} style={{ width: 120, fontSize: 13, padding: "8px 10px" }}>
            <option value="price">By Price</option>
            <option value="kills">By Kills</option>
            <option value="points">By Points</option>
          </select>
          <button onClick={onClose} style={{ background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.muted, width: 32, height: 32, borderRadius: 4, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>×</button>
        </div>

        {/* Team filter pills */}
        <div style={{ padding: "10px 20px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", gap: 5, flexWrap: "wrap" }}>
          <FilterPill label="ALL" active={filter === "all"} onClick={() => setFilter("all")} color={COLORS.accent} />
          {teams.map(t => (
            <FilterPill key={t._id} label={t.short} active={filter === t._id} onClick={() => setFilter(t._id)} color={t.color} />
          ))}
        </div>

        {/* Player list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 20px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {players.map(p => {
              const pid      = p._id.toString();
              const selected = myTeam.includes(pid);
              const { ok, reason } = canAddPlayer(p, myTeam, allPlayers);
              const disabled = !selected && !ok;
              return (
                <div
                  key={pid}
                  onClick={() => !disabled && onToggle(pid)}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    background: selected ? COLORS.accent + "12" : COLORS.card,
                    border: `1px solid ${selected ? COLORS.accent + "44" : COLORS.border}`,
                    borderRadius: 6, padding: "10px 14px",
                    cursor: disabled ? "not-allowed" : "pointer",
                    opacity: disabled ? 0.45 : 1,
                    transition: "all 0.12s",
                  }}
                >
                  {/* Team logo */}
                  <div style={{ width: 32, height: 32, borderRadius: 4, background: p.teamId?.color + "22", border: `1px solid ${p.teamId?.color + "44"}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                    {p.teamId?.logoUrl
                      ? <img src={p.teamId.logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                      : <span style={{ fontSize: 9, color: p.teamId?.color, fontFamily: FONTS.heading, fontWeight: 700 }}>{p.teamId?.short}</span>
                    }
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</p>
                    <p style={{ fontSize: 11, color: p.teamId?.color }}>{p.teamId?.short}</p>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <p style={{ fontSize: 13, fontFamily: FONTS.heading, fontWeight: 700, color: COLORS.accent }}>{p.price} BP</p>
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
        </div>

        {/* Footer */}
        <div style={{ padding: "12px 20px", borderTop: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13, color: COLORS.muted }}>{myTeam.length}/11 selected</span>
          <button className="btn-accent" style={{ padding: "9px 24px", fontSize: 13 }} onClick={onClose}>DONE</button>
        </div>
      </div>
    </>
  );
}

function FilterPill({ label, active, onClick, color }) {
  return (
    <button onClick={onClick} style={{ background: active ? color + "33" : COLORS.surface, color: active ? color : COLORS.muted, border: `1px solid ${active ? color : COLORS.border}`, padding: "4px 10px", borderRadius: 3, cursor: "pointer", fontFamily: FONTS.heading, fontWeight: 600, fontSize: 11, letterSpacing: "0.05em", transition: "all 0.15s" }}>
      {label}
    </button>
  );
}

function Loader() {
  return <div style={{ maxWidth: 1100, margin: "80px auto", textAlign: "center" }}><p style={{ color: COLORS.muted }}>Loading players...</p></div>;
}
