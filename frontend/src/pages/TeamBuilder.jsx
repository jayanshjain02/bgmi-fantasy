import { useState, useEffect } from "react";
import { getPlayers, getMyTeam, saveTeam } from "../utils/api";
import { canAddPlayer } from "../utils/scoring";
import PlayerCard  from "../components/PlayerCard";
import SquadPanel  from "../components/SquadPanel";
import { COLORS }  from "../constants/theme";

const mq = `
  .tb-layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
  .tb-squad-desktop { display: block; }
  .tb-mobile-bar    { display: none; }

  @media (max-width: 768px) {
    .tb-layout        { grid-template-columns: 1fr; }
    .tb-squad-desktop { display: none; }
    .tb-mobile-bar    { display: flex; }
  }
`;

export default function TeamBuilder({ registrationOpen }) {
  const [players,   setPlayers]   = useState([]);
  const [teams,     setTeams]     = useState([]);
  const [myTeam,    setMyTeam]    = useState([]);
  const [captain,   setCaptain]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [error,     setError]     = useState("");
  const [filter,    setFilter]    = useState("all");
  const [search,    setSearch]    = useState("");
  const [showPanel, setShowPanel] = useState(false);

  useEffect(() => {
    Promise.all([getPlayers(), getMyTeam()])
      .then(([pl, me]) => {
        setPlayers(pl);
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

  const filtered = players.filter(p => {
    if (filter !== "all" && (p.teamId?._id || p.teamId) !== filter) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const budgetUsed = myTeam.reduce((s, pid) => s + (players.find(p => p._id.toString() === pid)?.price || 0), 0);
  const canSave    = myTeam.length === 11 && !!captain;

  if (loading) return <Loader />;

  if (registrationOpen === false) {
    return (
      <div style={{ maxWidth: 600, margin: "80px auto", textAlign: "center", padding: "0 20px" }}>
        <p style={{ fontSize: 40, marginBottom: 16 }}>🔒</p>
        <h2 className="heading" style={{ fontSize: 28, fontWeight: 700, marginBottom: 12 }}>Registration Closed</h2>
        <p style={{ color: COLORS.muted, fontSize: 15 }}>The admin has closed team registration.</p>
      </div>
    );
  }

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
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>
        <div className="tb-layout">

          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, gap: 10 }}>
              <h2 className="heading" style={{ fontSize: 20, fontWeight: 700, whiteSpace: "nowrap" }}>
                SELECT PLAYERS
                {saved && <span className="tag" style={{ background: COLORS.success + "22", color: COLORS.success, marginLeft: 10 }}>SAVED</span>}
              </h2>
              <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: 140, fontSize: 13, padding: "8px 10px" }} />
            </div>

            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 14 }}>
              <FilterPill label="ALL" active={filter === "all"} onClick={() => setFilter("all")} color={COLORS.accent} />
              {teams.map(t => (
                <FilterPill key={t._id} label={t.short} active={filter === t._id} onClick={() => setFilter(t._id)} color={t.color} />
              ))}
            </div>

            {error && <p style={{ color: COLORS.danger, fontSize: 13, marginBottom: 10 }}>{error}</p>}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 8 }}>
              {filtered.map(p => {
                const pidStr    = p._id.toString();
                const selected  = myTeam.includes(pidStr);
                const isCaptain = captain === pidStr;
                const { ok }    = canAddPlayer(p, myTeam, players);
                return (
                  <PlayerCard
                    key={p._id}
                    player={p}
                    selected={selected}
                    isCaptain={isCaptain}
                    disabled={!selected && !ok}
                    onToggle={toggle}
                  />
                );
              })}
            </div>
          </div>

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
            {captain && <span style={{ color: COLORS.accent, marginLeft: 6, fontSize: 11 }}>C ✓</span>}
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
          <div style={{ position: "fixed", bottom: 60, left: 0, right: 0, background: COLORS.surface, borderTop: `1px solid ${COLORS.border}`, borderRadius: "12px 12px 0 0", zIndex: 201, maxHeight: "75vh", overflowY: "auto", padding: "16px 16px 20px" }}>
            <div style={{ width: 36, height: 4, background: COLORS.border, borderRadius: 2, margin: "0 auto 16px" }} />
            {squadPanel}
          </div>
        </>
      )}
    </>
  );
}

function FilterPill({ label, active, onClick, color }) {
  return (
    <button onClick={onClick} style={{ background: active ? color + "33" : COLORS.surface, color: active ? color : COLORS.muted, border: `1px solid ${active ? color : COLORS.border}`, padding: "4px 10px", borderRadius: 3, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: 11, letterSpacing: "0.05em", transition: "all 0.15s" }}>
      {label}
    </button>
  );
}

function Loader() {
  return <div style={{ maxWidth: 1100, margin: "80px auto", textAlign: "center" }}><p style={{ color: COLORS.muted }}>Loading players...</p></div>;
}
