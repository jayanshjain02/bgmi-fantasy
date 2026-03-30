import { useState, useEffect } from "react";
import { COLORS } from "../constants/theme";
import {
  getSettings, updateSettings,
  getPlayers, updatePlayer, createPlayer, deletePlayer,
  getTeams, updateTeam,
  getMatches, createMatch, deleteMatch, getFinishEntries, saveFinishEntries,
  getAllUsers, deleteUserTeam, deleteUser,
  getFeedback, deleteFeedback,
  getUserTeam, getScores,
} from "../utils/api";

const TAB_ITEMS = ["overview", "players", "teams", "matches", "users", "feedback"];
const TAB_ICONS = { overview: "◈", players: "👤", teams: "🛡", matches: "📊", users: "👥", feedback: "💬" };

export default function AdminDashboard({ onLogout }) {
  const [tab, setTab] = useState("overview");

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg }}>
      {/* Admin nav */}
      <nav style={{ background: COLORS.surface, borderBottom: `1px solid ${COLORS.border}`, position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 20px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 56 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: COLORS.accent, fontSize: 18 }}>⚙</span>
            <span className="heading" style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0.08em" }}>
              BGMI <span style={{ color: COLORS.accent }}>ADMIN</span>
            </span>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {TAB_ITEMS.map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                background:   tab === t ? COLORS.accent + "18" : "transparent",
                color:        tab === t ? COLORS.accent : COLORS.muted,
                border:       "none",
                borderBottom: tab === t ? `2px solid ${COLORS.accent}` : "2px solid transparent",
                padding: "8px 14px", borderRadius: 4, cursor: "pointer",
                fontFamily: "'Rajdhani', sans-serif", fontWeight: 600,
                fontSize: 13, letterSpacing: "0.06em", transition: "all 0.15s",
              }}>
                {t.toUpperCase()}
              </button>
            ))}
          </div>
          <button className="btn-ghost" style={{ fontSize: 12 }} onClick={onLogout}>LOGOUT</button>
        </div>
      </nav>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 20px" }}>
        {tab === "overview"  && <OverviewTab />}
        {tab === "players"   && <PlayersTab />}
        {tab === "teams"     && <TeamsTab />}
        {tab === "matches"   && <MatchesTab />}
        {tab === "users"     && <UsersTab />}
        {tab === "feedback"  && <FeedbackTab />}
      </div>
    </div>
  );
}

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab() {
  const [settings, setSettings] = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [msg,      setMsg]      = useState("");

  useEffect(() => {
    getSettings().then(setSettings).finally(() => setLoading(false));
  }, []);

  const toggle = async () => {
    setSaving(true); setMsg("");
    try {
      const updated = await updateSettings({ registrationOpen: !settings.registrationOpen });
      setSettings(updated);
      setMsg(updated.registrationOpen ? "Registration is now OPEN" : "Registration is now CLOSED");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p style={{ color: COLORS.muted }}>Loading...</p>;

  const isOpen = settings?.registrationOpen;

  return (
    <div style={{ maxWidth: 600 }}>
      <h2 className="heading" style={{ fontSize: 22, fontWeight: 700, marginBottom: 24 }}>TOURNAMENT OVERVIEW</h2>

      <SectionCard title="REGISTRATION CONTROL">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontWeight: 500, marginBottom: 4 }}>Team Registration</p>
            <p style={{ fontSize: 13, color: COLORS.muted }}>
              {isOpen ? "Users can currently build and save their teams." : "Team building is locked. Users cannot save teams."}
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
            <StatusBadge open={isOpen} />
            <button
              className={isOpen ? "btn-danger" : "btn-accent"}
              style={{ fontSize: 13, padding: "7px 16px" }}
              onClick={toggle}
              disabled={saving}
            >
              {saving ? "..." : isOpen ? "CLOSE REGISTRATION" : "OPEN REGISTRATION"}
            </button>
          </div>
        </div>
        {msg && <p style={{ marginTop: 12, fontSize: 13, color: isOpen ? COLORS.success : COLORS.danger }}>{msg}</p>}
      </SectionCard>

      <SectionCard title="TOURNAMENT NAME">
        <TournamentNameEditor settings={settings} setSettings={setSettings} />
      </SectionCard>
    </div>
  );
}

function TournamentNameEditor({ settings, setSettings }) {
  const [name,   setName]   = useState(settings?.tournamentName || "");
  const [saving, setSaving] = useState(false);
  const [msg,    setMsg]    = useState("");

  const save = async () => {
    setSaving(true); setMsg("");
    try {
      const updated = await updateSettings({ tournamentName: name });
      setSettings(updated);
      setMsg("Saved!");
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
      <div style={{ flex: 1 }}>
        <input type="text" value={name} onChange={e => setName(e.target.value)} />
      </div>
      <button className="btn-accent" style={{ padding: "10px 18px", whiteSpace: "nowrap" }} onClick={save} disabled={saving}>
        {saving ? "..." : "SAVE"}
      </button>
      {msg && <span style={{ fontSize: 13, color: COLORS.success }}>{msg}</span>}
    </div>
  );
}

// ── Players Tab ───────────────────────────────────────────────────────────────
function PlayersTab() {
  const [players, setPlayers] = useState([]);
  const [teams,   setTeams]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [adding,  setAdding]  = useState(false);
  const [form,    setForm]    = useState({});
  const [msg,     setMsg]     = useState("");
  const [filterTeam, setFilterTeam] = useState("all");
  const [sortBy,     setSortBy]     = useState("name");

  useEffect(() => {
    Promise.all([getPlayers(), getTeams()])
      .then(([pl, tm]) => { setPlayers(pl); setTeams(tm); })
      .finally(() => setLoading(false));
  }, []);

  const startEdit = (p) => {
    setEditing(p._id);
    setAdding(false);
    setForm({ name: p.name, price: p.price, totalFinishes: p.totalFinishes, teamId: p.teamId._id || p.teamId });
    setMsg("");
  };

  const startAdd = () => {
    setAdding(true);
    setEditing(null);
    setForm({ name: "", price: 7, totalFinishes: 0, teamId: teams[0]?._id || "" });
    setMsg("");
  };

  const saveEdit = async () => {
    setMsg("");
    try {
      const updated = await updatePlayer(editing, { name: form.name, price: Number(form.price), totalFinishes: Number(form.totalFinishes), teamId: form.teamId });
      setPlayers(players.map(p => p._id === editing ? { ...updated, teamId: teams.find(t => t._id === updated.teamId?._id || t._id === updated.teamId) || updated.teamId } : p));
      setEditing(null);
      setMsg("Player updated.");
    } catch (err) { setMsg(err.message); }
  };

  const saveAdd = async () => {
    setMsg("");
    try {
      const created = await createPlayer({ name: form.name, price: Number(form.price), totalFinishes: Number(form.totalFinishes), teamId: form.teamId });
      const populated = { ...created, teamId: teams.find(t => t._id === form.teamId) || created.teamId };
      setPlayers([...players, populated]);
      setAdding(false);
      setMsg("Player added.");
    } catch (err) { setMsg(err.message); }
  };

  const remove = async (id) => {
    if (!confirm("Delete this player?")) return;
    try {
      await deletePlayer(id);
      setPlayers(players.filter(p => p._id !== id));
    } catch (err) { setMsg(err.message); }
  };

  // Filter + sort
  const displayed = players
    .filter(p => filterTeam === "all" || (p.teamId?._id || p.teamId) === filterTeam)
    .sort((a, b) => {
      if (sortBy === "name")  return a.name.localeCompare(b.name);
      if (sortBy === "price") return b.price - a.price;
      return 0;
    });

  if (loading) return <p style={{ color: COLORS.muted }}>Loading players...</p>;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <h2 className="heading" style={{ fontSize: 22, fontWeight: 700 }}>PLAYERS ({displayed.length}/{players.length})</h2>
        <button className="btn-accent" style={{ fontSize: 13 }} onClick={startAdd}>+ ADD PLAYER</button>
      </div>

      {/* Filters row */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {/* Team filter */}
        <select
          value={filterTeam}
          onChange={e => setFilterTeam(e.target.value)}
          style={{ width: 180, fontSize: 13, padding: "7px 10px" }}
        >
          <option value="all">All Teams</option>
          {teams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>

        {/* Sort buttons */}
        <div style={{ display: "flex", gap: 6 }}>
          {[["name","NAME"],["price","PRICE"]].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setSortBy(val)}
              className={sortBy === val ? "btn-accent" : "btn-ghost"}
              style={{ padding: "6px 14px", fontSize: 12 }}
            >
              {label} {sortBy === val ? (val === "price" ? "↓" : "A–Z") : ""}
            </button>
          ))}
        </div>

        {/* Active filter chip */}
        {filterTeam !== "all" && (
          <button
            onClick={() => setFilterTeam("all")}
            style={{ background: COLORS.accent + "22", border: `1px solid ${COLORS.accent + "55"}`, color: COLORS.accent, borderRadius: 4, padding: "5px 12px", fontSize: 12, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700 }}
          >
            {teams.find(t => t._id === filterTeam)?.name} ×
          </button>
        )}
      </div>

      {msg && <p style={{ color: COLORS.success, fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      {adding && (
        <PlayerForm form={form} setForm={setForm} teams={teams} onSave={saveAdd} onCancel={() => setAdding(false)} title="ADD PLAYER" />
      )}

      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 80px 80px 100px", padding: "10px 16px", background: COLORS.surface, borderBottom: `1px solid ${COLORS.border}` }}>
          {["PLAYER","TEAM","PRICE","FINISHES",""].map(h => (
            <span key={h} style={{ fontSize: 11, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em" }}>{h}</span>
          ))}
        </div>

        {displayed.length === 0 ? (
          <p style={{ padding: "20px 16px", color: COLORS.muted, fontSize: 13 }}>No players match the current filter.</p>
        ) : displayed.map(p => (
          <div key={p._id}>
            {editing === p._id ? (
              <div style={{ padding: "12px 16px", borderBottom: `1px solid ${COLORS.border}22`, background: COLORS.accent + "08" }}>
                <PlayerForm form={form} setForm={setForm} teams={teams} onSave={saveEdit} onCancel={() => setEditing(null)} title="EDIT PLAYER" inline />
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 80px 80px 100px", padding: "11px 16px", borderBottom: `1px solid ${COLORS.border}22`, alignItems: "center" }}>
                <span style={{ fontWeight: 500 }}>{p.name}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: p.teamId?.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, color: p.teamId?.color }}>{p.teamId?.name || p.teamId?.short}</span>
                </div>
                <span style={{ fontSize: 13, color: COLORS.accent, fontWeight: 600 }}>{p.price} BP</span>
                <span style={{ fontSize: 13 }}>{p.totalFinishes}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="btn-ghost" style={{ padding: "4px 10px", fontSize: 11 }} onClick={() => startEdit(p)}>EDIT</button>
                  <button className="btn-danger" style={{ padding: "4px 10px", fontSize: 11 }} onClick={() => remove(p._id)}>DEL</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlayerForm({ form, setForm, teams, onSave, onCancel, title, inline }) {
  const f = (k) => (e) => setForm(prev => ({ ...prev, [k]: e.target.value }));

  return (
    <div style={{ background: inline ? "transparent" : COLORS.card, border: inline ? "none" : `1px solid ${COLORS.border}`, borderRadius: inline ? 0 : 6, padding: inline ? 0 : 20, marginBottom: inline ? 0 : 16 }}>
      {!inline && <p className="heading" style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, color: COLORS.muted, letterSpacing: "0.08em" }}>{title}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 80px 80px 1fr", gap: 10, alignItems: "end" }}>
        <div>
          {!inline && <label>NAME</label>}
          <input type="text" value={form.name} onChange={f("name")} placeholder="Player name" />
        </div>
        <div>
          {!inline && <label>TEAM</label>}
          <select value={form.teamId} onChange={f("teamId")}>
            {teams.map(t => <option key={t._id} value={t._id}>{t.short} — {t.name}</option>)}
          </select>
        </div>
        <div>
          {!inline && <label>PRICE</label>}
          <input type="number" min="1" max="15" value={form.price} onChange={f("price")} />
        </div>
        <div>
          {!inline && <label>FINISHES</label>}
          <input type="number" min="0" value={form.totalFinishes} onChange={f("totalFinishes")} />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="btn-accent" style={{ padding: "10px 14px", fontSize: 12, flex: 1 }} onClick={onSave}>SAVE</button>
          <button className="btn-ghost"  style={{ padding: "10px 10px", fontSize: 12 }} onClick={onCancel}>✕</button>
        </div>
      </div>
    </div>
  );
}

// ── Matches Tab ───────────────────────────────────────────────────────────────
function MatchesTab() {
  const [matches,      setMatches]      = useState([]);
  const [teams,        setTeams]        = useState([]);
  const [players,      setPlayers]      = useState([]);
  const [finishData,   setFinishData]   = useState({});
  const [loading,      setLoading]      = useState(true);
  const [showPlacement,setShowPlacement]= useState(false);
  const [showFinishes, setShowFinishes] = useState(false);
  const [msg,          setMsg]          = useState("");
  const [filterTeam,   setFilterTeam]   = useState("all");
  const [expanded,     setExpanded]     = useState(null);

  useEffect(() => {
    Promise.all([getMatches(), getTeams(), getPlayers(), getFinishEntries()])
      .then(([m, t, pl, fe]) => {
        setMatches(m);
        setTeams(t);
        setPlayers(pl);
        // Build finishData map: { [playerId]: { totalFinishes, contribution } }
        const fd = {};
        fe.forEach(e => {
          const pid = e.playerId?._id || e.playerId;
          fd[pid] = { totalFinishes: e.totalFinishes, contribution: e.contribution };
        });
        setFinishData(fd);
      })
      .finally(() => setLoading(false));
  }, []);

  const removeMatch = async (id) => {
    if (!confirm("Delete this match result?")) return;
    try {
      await deleteMatch(id);
      setMatches(matches.filter(m => m._id !== id));
    } catch (err) { setMsg(err.message); }
  };

  const teamMap = Object.fromEntries(teams.map(t => [t._id, t]));

  const displayed = filterTeam === "all"
    ? [...matches].reverse()
    : [...matches].filter(m => m.teamResults?.some(r => (r.teamId?._id || r.teamId) === filterTeam)).reverse();

  // Tier label helper
  const tierLabel = (f) => {
    if (f <= 5)  return "5 pts (0–5)";
    if (f <= 10) return "10 pts (6–10)";
    if (f <= 15) return "15 pts (11–15)";
    if (f <= 20) return "20 pts (16–20)";
    if (f <= 25) return "25 pts (21–25)";
    if (f <= 30) return "30 pts (26–30)";
    return "35 pts (31+)";
  };

  if (loading) return <p style={{ color: COLORS.muted }}>Loading...</p>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <h2 className="heading" style={{ fontSize: 22, fontWeight: 700 }}>MATCH DATA</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn-accent" style={{ fontSize: 13 }} onClick={() => { setShowPlacement(!showPlacement); setShowFinishes(false); setMsg(""); }}>
            {showPlacement ? "CANCEL" : "+ ADD PLACEMENT"}
          </button>
          <button className="btn-ghost" style={{ fontSize: 13, borderColor: COLORS.success, color: COLORS.success }} onClick={() => { setShowFinishes(!showFinishes); setShowPlacement(false); setMsg(""); }}>
            {showFinishes ? "CANCEL" : "⚡ ADD FINISHES"}
          </button>
        </div>
      </div>

      {msg && <p style={{ color: COLORS.success, fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      {/* Placement entry form */}
      {showPlacement && (
        <PlacementForm
          teams={teams}
          matchNumber={matches.length + 1}
          onSubmit={async (data) => {
            try {
              await createMatch(data);
              const refreshed = await getMatches();
              setMatches(refreshed);
              setShowPlacement(false);
              setMsg(`Match #${data.matchNumber} placement saved.`);
            } catch (err) { setMsg(err.message); }
          }}
        />
      )}

      {/* Finishes entry form */}
      {showFinishes && (
        <FinishesForm
          players={players}
          teams={teams}
          finishData={finishData}
          onSubmit={async (entries) => {
            try {
              await saveFinishEntries(entries);
              // Refresh finish data
              const fe = await getFinishEntries();
              const fd = {};
              fe.forEach(e => { const pid = e.playerId?._id || e.playerId; fd[pid] = { totalFinishes: e.totalFinishes, contribution: e.contribution }; });
              setFinishData(fd);
              setShowFinishes(false);
              setMsg("Finish data saved successfully.");
            } catch (err) { setMsg(err.message); }
          }}
        />
      )}

      {/* Tier reference */}
      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "12px 16px", marginBottom: 16 }}>
        <p style={{ fontSize: 11, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em", marginBottom: 8 }}>FINISH TIER REFERENCE</p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[["0–5","5"],["6–10","10"],["11–15","15"],["16–20","20"],["21–25","25"],["26–30","30"],["31+","35"]].map(([r, p]) => (
            <div key={r} style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 4, padding: "4px 10px", textAlign: "center" }}>
              <p style={{ fontSize: 11, color: COLORS.muted }}>{r} finishes</p>
              <p style={{ fontSize: 13, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: COLORS.accent }}>{p} pts</p>
            </div>
          ))}
        </div>
      </div>

      {/* Team filter */}
      <div style={{ marginBottom: 16, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <select value={filterTeam} onChange={e => setFilterTeam(e.target.value)} style={{ width: 220, fontSize: 13, padding: "7px 10px" }}>
          <option value="all">All Teams — Placement Matches ({matches.length})</option>
          {teams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>
        {filterTeam !== "all" && (
          <button onClick={() => setFilterTeam("all")} style={{ background: COLORS.accent + "22", border: `1px solid ${COLORS.accent + "55"}`, color: COLORS.accent, borderRadius: 4, padding: "5px 12px", fontSize: 12, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700 }}>
            {teams.find(t => t._id === filterTeam)?.name} ×
          </button>
        )}
      </div>

      {/* Placement matches list */}
      {displayed.length === 0 ? (
        <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: 32, textAlign: "center" }}>
          <p style={{ color: COLORS.muted, fontSize: 14 }}>No placement matches entered yet.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
          {displayed.map(m => {
            const isOpen = expanded === m._id;
            const sorted = [...(m.teamResults || [])].sort((a, b) => a.position - b.position);
            return (
              <div key={m._id} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8 }}>
                <div onClick={() => setExpanded(isOpen ? null : m._id)} style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                  <div>
                    <p className="heading" style={{ fontWeight: 700, fontSize: 18 }}>
                      Match #{m.matchNumber}
                      {m.label && <span style={{ color: COLORS.muted, fontWeight: 400, fontSize: 15, marginLeft: 8 }}>— {m.label}</span>}
                    </p>
                    <p style={{ fontSize: 13, color: COLORS.muted, marginTop: 3 }}>{m.teamResults?.length || 0} teams</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ color: COLORS.muted, fontSize: 13 }}>{isOpen ? "▲" : "▼"}</span>
                    <button className="btn-danger" style={{ fontSize: 12, padding: "5px 12px" }} onClick={e => { e.stopPropagation(); removeMatch(m._id); }}>DELETE</button>
                  </div>
                </div>
                {isOpen && sorted.length > 0 && (
                  <div style={{ borderTop: `1px solid ${COLORS.border}`, padding: "14px 18px" }}>
                    <p style={{ fontSize: 12, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em", marginBottom: 10 }}>PLACEMENTS</p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 8 }}>
                      {sorted.map(r => {
                        const tid  = r.teamId?._id || r.teamId;
                        const team = teamMap[tid] || r.teamId;
                        const pos  = r.position;
                        const posColor = pos === 1 ? "#FFD700" : pos === 2 ? "#C0C0C0" : pos === 3 ? "#CD7F32" : COLORS.muted;
                        return (
                          <div key={tid} style={{ background: COLORS.surface, borderRadius: 5, padding: "8px 12px", display: "flex", alignItems: "center", gap: 10, borderLeft: `3px solid ${team?.color || COLORS.border}` }}>
                            <span style={{ fontSize: 16, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: posColor, minWidth: 28 }}>#{pos}</span>
                            <p style={{ fontSize: 14, fontWeight: 700, color: team?.color || COLORS.text }}>{team?.name || team?.short || "—"}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Finish entries summary */}
      <div>
        <p className="heading" style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
          FINISH ENTRIES <span style={{ color: COLORS.muted, fontSize: 13, fontWeight: 400 }}>({Object.keys(finishData).length} players entered)</span>
        </p>
        {Object.keys(finishData).length === 0 ? (
          <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: 24, textAlign: "center" }}>
            <p style={{ color: COLORS.muted, fontSize: 14 }}>No finish data entered yet. Click "⚡ ADD FINISHES" above.</p>
          </div>
        ) : (
          <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", padding: "10px 16px", background: COLORS.surface, borderBottom: `1px solid ${COLORS.border}` }}>
              {["PLAYER","TEAM","FINISHES","TIER","CONTRIB %"].map(h => (
                <span key={h} style={{ fontSize: 11, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em" }}>{h}</span>
              ))}
            </div>
            {players
              .filter(p => finishData[p._id])
              .sort((a, b) => (finishData[b._id]?.totalFinishes || 0) - (finishData[a._id]?.totalFinishes || 0))
              .map(p => {
                const fd = finishData[p._id];
                const team = typeof p.teamId === "object" ? p.teamId : teams.find(t => t._id === p.teamId);
                return (
                  <div key={p._id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1fr", padding: "10px 16px", borderBottom: `1px solid ${COLORS.border}22`, alignItems: "center" }}>
                    <span style={{ fontWeight: 600 }}>{p.name}</span>
                    <span style={{ fontSize: 12, color: team?.color }}>{team?.short}</span>
                    <span style={{ fontSize: 13, color: COLORS.success, fontWeight: 700 }}>{fd.totalFinishes}</span>
                    <span style={{ fontSize: 12, color: COLORS.accent }}>{tierLabel(fd.totalFinishes)}</span>
                    <span style={{ fontSize: 12, color: COLORS.muted }}>{fd.contribution}%</span>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Placement Entry Form ──────────────────────────────────────────────────────
function PlacementForm({ teams, matchNumber, onSubmit }) {
  const [label,     setLabel]    = useState("");
  const [positions, setPos]      = useState(() => Object.fromEntries(teams.map((t, i) => [t._id, ""])));

  const handleSubmit = () => {
    const teamResults = teams.map(t => ({ teamId: t._id, position: Number(positions[t._id]) }));
    onSubmit({ matchNumber, label, teamResults });
  };

  return (
    <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 20, marginBottom: 20 }}>
      <p className="heading" style={{ fontSize: 15, fontWeight: 700, color: COLORS.muted, letterSpacing: "0.08em", marginBottom: 16 }}>MATCH #{matchNumber} — PLACEMENT</p>
      <div style={{ marginBottom: 16 }}>
        <label>LABEL (optional)</label>
        <input type="text" value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Day 1 — Match 1" />
      </div>
      <p style={{ fontSize: 12, color: COLORS.muted, marginBottom: 10, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.06em" }}>TEAM PLACEMENTS (1–16)</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 20 }}>
        {teams.map(t => (
          <div key={t._id} style={{ background: COLORS.surface, borderRadius: 5, padding: "8px 10px", display: "flex", alignItems: "center", gap: 8, borderLeft: `3px solid ${t.color}` }}>
            <span style={{ fontSize: 13, color: t.color, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, minWidth: 32 }}>{t.short}</span>
            <input type="number" min="1" max="16" value={positions[t._id] || ""} onChange={e => setPos(prev => ({ ...prev, [t._id]: e.target.value }))} style={{ padding: "4px 6px", fontSize: 14, textAlign: "center" }} />
          </div>
        ))}
      </div>
      <button className="btn-accent" style={{ padding: "11px 28px", fontSize: 14 }} onClick={handleSubmit}>
        SAVE PLACEMENT →
      </button>
    </div>
  );
}

// ── Finishes Entry Form ───────────────────────────────────────────────────────
function FinishesForm({ players, teams, finishData, onSubmit }) {
  const [data, setData] = useState(() => {
    const d = {};
    players.forEach(p => {
      const pid = p._id.toString();
      d[pid] = { totalFinishes: finishData[pid]?.totalFinishes ?? "",
                 contribution: finishData[pid]?.contribution ?? ""};
    });
    return d;
  });
  const [filterTeam, setFilterTeam] = useState("all");
  const [msg,        setMsg]        = useState("");

  const filteredPlayers = filterTeam === "all"
    ? players
    : players.filter(p => (p.teamId?._id || p.teamId) === filterTeam);

  const handleSubmit = () => {
    const entries = players.map(p => ({
      playerId:      p._id,
      totalFinishes: Number(data[p._id]?.totalFinishes || 0),
      contribution:  Number(data[p._id]?.contribution  || 0),
    }));
    onSubmit(entries);
  };

  const tierPts = (f) => {
    if (f <= 5)  return 5;  if (f <= 10) return 10; if (f <= 15) return 15;
    if (f <= 20) return 20; if (f <= 25) return 25; if (f <= 30) return 30;
    return 35;
  };

  return (
    <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 20, marginBottom: 20 }}>
      <p className="heading" style={{ fontSize: 15, fontWeight: 700, color: COLORS.muted, letterSpacing: "0.08em", marginBottom: 4 }}>TOTAL FINISHES (all matches)</p>
      <p style={{ fontSize: 12, color: COLORS.muted, marginBottom: 16 }}>Enter aggregated totals across all 18 matches. Contribution % is optional.</p>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <select value={filterTeam} onChange={e => setFilterTeam(e.target.value)} style={{ width: 200, fontSize: 13, padding: "7px 10px" }}>
          <option value="all">All Teams</option>
          {teams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginBottom: 20 }}>
        {filteredPlayers.map(p => {
          const pid  = p._id.toString();
          const team = typeof p.teamId === "object" ? p.teamId : teams.find(t => t._id === p.teamId);
          const fin  = Number(data[pid]?.totalFinishes || 0);
          return (
            <div key={pid} style={{ background: COLORS.surface, borderRadius: 6, padding: "10px 12px", borderLeft: `3px solid ${team?.color || COLORS.border}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div>
                  <p style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</p>
                  <p style={{ fontSize: 11, color: team?.color }}>{team?.short}</p>
                </div>
                <span style={{ fontSize: 11, color: COLORS.accent, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700 }}>{tierPts(fin)} pts</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <div>
                  <label style={{ fontSize: 10, marginBottom: 3 }}>FINISHES</label>
                  <input type="number" min="0" value={data[pid]?.totalFinishes ?? 0}
                    onChange={e => setData(prev => ({ ...prev, [pid]: { ...prev[pid], totalFinishes: e.target.value } }))}
                    style={{ padding: "5px 8px", fontSize: 14, textAlign: "center" }} />
                </div>
                <div>
                  <label style={{ fontSize: 10, marginBottom: 3 }}>CONTRIB %</label>
                  <input type="number" min="0" max="100" value={data[pid]?.contribution ?? 0}
                    onChange={e => setData(prev => ({ ...prev, [pid]: { ...prev[pid], contribution: e.target.value } }))}
                    style={{ padding: "5px 8px", fontSize: 14, textAlign: "center" }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {msg && <p style={{ color: COLORS.danger, fontSize: 13, marginBottom: 12 }}>{msg}</p>}
      <button className="btn-accent" style={{ padding: "11px 28px", fontSize: 14 }} onClick={handleSubmit}>
        SAVE FINISH DATA →
      </button>
    </div>
  );
}

// ── Users Tab ─────────────────────────────────────────────────────────────────
function UsersTab() {
  const [users,       setUsers]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [msg,         setMsg]         = useState("");
  const [viewing,     setViewing]     = useState(null);
  const [teamData,    setTeamData]    = useState(null);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError,   setTeamError]   = useState("");

  useEffect(() => {
    getAllUsers().then(setUsers).finally(() => setLoading(false));
  }, []);

  const handleDeleteUser = async (username) => {
    if (!confirm(`Permanently delete ${username}'s account? This cannot be undone.`)) return;
    setMsg("");
    try {
      await deleteUser(username);
      setUsers(users.filter(u => u.username !== username));
      setMsg(`${username} has been deleted.`);
    } catch (err) { setMsg(err.message); }
  };

  const handleDeleteTeam = async (username) => {
    if (!confirm(`Clear ${username}'s saved team? They will need to rebuild it.`)) return;
    setMsg("");
    try {
      await deleteUserTeam(username);
      setUsers(users.map(u => u.username === username ? { ...u, teamSaved: false, team: [] } : u));
      setMsg(`${username}'s team has been cleared.`);
    } catch (err) { setMsg(err.message); }
  };

  const openTeam = async (username) => {
    setViewing(username);
    setTeamData(null); setTeamError(""); setTeamLoading(true);
    try {
      const [data, sc] = await Promise.all([getUserTeam(username), getScores()]);
      setTeamData({ ...data, scores: sc || {} });
    } catch (err) { setTeamError(err.message); }
    finally { setTeamLoading(false); }
  };

  const closeDrawer = () => { setViewing(null); setTeamData(null); setTeamError(""); };

  if (loading) return <p style={{ color: COLORS.muted }}>Loading users...</p>;

  return (
    <div>
      <h2 className="heading" style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>REGISTERED USERS ({users.length})</h2>

      {msg && <p style={{ color: COLORS.success, fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 100px 1fr", padding: "10px 16px", background: COLORS.surface, borderBottom: `1px solid ${COLORS.border}` }}>
          {["USERNAME", "JOINED", "STATUS", "ACTIONS"].map((h, i) => (
            <span key={i} style={{ fontSize: 11, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em" }}>{h}</span>
          ))}
        </div>
        {users.length === 0 ? (
          <p style={{ padding: 24, color: COLORS.muted, fontSize: 14, textAlign: "center" }}>No users yet.</p>
        ) : users.map(u => (
          <div key={u._id} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 100px 1fr", padding: "11px 16px", borderBottom: `1px solid ${COLORS.border}22`, alignItems: "center", background: viewing === u.username ? COLORS.accent + "08" : "transparent" }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>{u.username}</span>
            <span style={{ fontSize: 13, color: COLORS.muted }}>{new Date(u.createdAt).toLocaleDateString()}</span>
            <span>
              {u.teamSaved
                ? <span className="tag" style={{ background: COLORS.success + "22", color: COLORS.success }}>SAVED</span>
                : <span className="tag" style={{ background: COLORS.border, color: COLORS.muted }}>PENDING</span>
              }
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {u.teamSaved && (
                <button className="btn-ghost" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => openTeam(u.username)}>
                  VIEW TEAM
                </button>
              )}
              {u.teamSaved && (
                <button className="btn-danger" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => handleDeleteTeam(u.username)}>
                  DEL TEAM
                </button>
              )}
              <button className="btn-danger" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => handleDeleteUser(u.username)}>
                DEL USER
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Team viewer drawer */}
      {viewing && (
        <AdminTeamDrawer
          username={viewing}
          teamData={teamData}
          loading={teamLoading}
          error={teamError}
          onClose={closeDrawer}
        />
      )}
    </div>
  );
}

function AdminTeamDrawer({ username, teamData, loading, error, onClose }) {
  const grouped = {};
  if (teamData?.players) {
    teamData.players.forEach(p => {
      const key = p.teamId?.short || "?";
      if (!grouped[key]) grouped[key] = { team: p.teamId, players: [] };
      grouped[key].players.push(p);
    });
  }
  const totalPrice = teamData?.players?.reduce((s, p) => s + (p.price || 0), 0) || 0;

  // Safely parse a score entry — handles both old number format and new object format
  const parseScore = (pid) => {
    const raw = teamData?.scores?.[pid];
    if (!raw) return { total: 0, finishes: 0, placement: 0, penalty: 0 };
    if (typeof raw === "number") return { total: raw, finishes: 0, placement: 0, penalty: 0 };
    return {
      total:     raw.total     ?? 0,
      finishes:  raw.finishes  ?? 0,
      placement: raw.placement ?? 0,
      penalty:   raw.penalty   ?? 0,
    };
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 200 }} />
      <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: 380, background: COLORS.surface, borderLeft: `1px solid ${COLORS.border}`, zIndex: 201, display: "flex", flexDirection: "column", animation: "slideIn 0.2s ease" }}>
        <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        {/* Header */}
        <div style={{ padding: "20px 24px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: 11, color: COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.08em", marginBottom: 4 }}>VIEWING SQUAD</p>
            <p className="heading" style={{ fontSize: 22, fontWeight: 700 }}><span style={{ color: COLORS.accent }}>{username}</span></p>
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: `1px solid ${COLORS.border}`, color: COLORS.muted, width: 32, height: 32, borderRadius: 4, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          {loading && <p style={{ color: COLORS.muted, textAlign: "center", paddingTop: 40 }}>Loading squad...</p>}
          {error   && <p style={{ color: COLORS.danger, textAlign: "center", paddingTop: 40 }}>{error}</p>}
          {teamData && !loading && (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
                <span style={{ fontSize: 12, color: COLORS.muted, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 3, padding: "3px 10px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600 }}>
                  {totalPrice} / 100 BP
                </span>
              </div>
              {Object.values(grouped).map(({ team, players }) => (
                <div key={team?.short || Math.random()} style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: team?.color || COLORS.muted }} />
                    <span style={{ fontSize: 12, color: team?.color || COLORS.muted, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.06em" }}>{team?.name || "Unknown"}</span>
                    <div style={{ flex: 1, height: "1px", background: (team?.color || COLORS.border) + "33" }} />
                  </div>
                  {players.map(p => {
                    const isCaptain = teamData.captain?.toString() === p._id?.toString();
                    const sc        = parseScore(p._id?.toString());
                    const total     = isCaptain ? sc.total * 2 : sc.total;
                    return (
                      <div key={p._id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: isCaptain ? COLORS.accent + "14" : COLORS.card, borderRadius: 4, padding: "9px 12px", marginBottom: 6, borderLeft: `3px solid ${isCaptain ? COLORS.accent : (team?.color || COLORS.border)}` }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                          <span style={{ fontWeight: 600, fontSize: 15 }}>{p.name || "—"}</span>
                          {isCaptain && <span style={{ fontSize: 9, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, background: COLORS.accent, color: "#0A0A0B", borderRadius: 2, padding: "1px 5px" }}>C</span>}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: 12, color: COLORS.success }}>⚡ {sc.finishes}</span>
                          <span style={{ fontSize: 12, color: COLORS.accent }}>🏆 {sc.placement}</span>
                          {sc.penalty < 0 && <span style={{ fontSize: 11, color: COLORS.danger }}>{sc.penalty}</span>}
                          <span style={{ fontSize: 13, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: isCaptain ? COLORS.accent : COLORS.text }}>
                            {total}{isCaptain && <span style={{ fontSize: 10, color: COLORS.accent }}> ×2</span>}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </>
          )}
        </div>

        {teamData && !loading && (
          <div style={{ padding: "14px 24px", borderTop: `1px solid ${COLORS.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: COLORS.muted }}>{teamData.players?.length || 0} players</span>
            <span style={{ fontSize: 11, color: COLORS.muted }}>{[...new Set((teamData.players || []).map(p => p.teamId?.short).filter(Boolean))].join(" · ")}</span>
          </div>
        )}
      </div>
    </>
  );
}

// ── Teams Tab ─────────────────────────────────────────────────────────────────
function TeamsTab() {
  const [teams,   setTeams]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [msg,     setMsg]     = useState("");

  useEffect(() => {
    getTeams().then(setTeams).finally(() => setLoading(false));
  }, []);

  const startEdit = (team) => {
    setEditing(team._id);
    setLogoUrl(team.logoUrl || "");
    setMsg("");
  };

  const saveLogoUrl = async (id) => {
    try {
      const updated = await updateTeam(id, { logoUrl });
      setTeams(teams.map(t => t._id === id ? { ...t, logoUrl: updated.logoUrl } : t));
      setEditing(null);
      setMsg("Logo URL saved.");
    } catch (err) {
      setMsg(err.message);
    }
  };

  if (loading) return <p style={{ color: COLORS.muted }}>Loading teams...</p>;

  return (
    <div>
      <h2 className="heading" style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>TEAM LOGOS</h2>
      <p style={{ color: COLORS.muted, fontSize: 13, marginBottom: 20 }}>Paste a direct image URL for each team's logo. Use any publicly hosted image (Discord CDN, Imgur, etc.)</p>

      {msg && <p style={{ color: COLORS.success, fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {teams.map(t => (
          <div key={t._id} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "14px 18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {/* Logo preview */}
              <div style={{ width: 44, height: 44, borderRadius: 6, background: t.color + "22", border: `1px solid ${t.color + "44"}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                {t.logoUrl
                  ? <img src={t.logoUrl} alt={t.short} style={{ width: "100%", height: "100%", objectFit: "contain" }} onError={e => { e.target.style.display = "none"; }} />
                  : <span style={{ fontSize: 11, color: t.color, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700 }}>{t.short}</span>
                }
              </div>

              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{t.name}</p>
                {editing === t._id ? (
                  <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={e => setLogoUrl(e.target.value)}
                      placeholder="https://example.com/logo.png"
                      style={{ fontSize: 13, padding: "6px 10px" }}
                      autoFocus
                    />
                    <button className="btn-accent" style={{ padding: "6px 14px", fontSize: 12, whiteSpace: "nowrap" }} onClick={() => saveLogoUrl(t._id)}>SAVE</button>
                    <button className="btn-ghost"  style={{ padding: "6px 10px", fontSize: 12 }} onClick={() => setEditing(null)}>✕</button>
                  </div>
                ) : (
                  <p style={{ fontSize: 12, color: t.logoUrl ? COLORS.success : COLORS.muted, marginTop: 2 }}>
                    {t.logoUrl ? "Logo set ✓" : "No logo yet"}
                  </p>
                )}
              </div>

              {editing !== t._id && (
                <button className="btn-ghost" style={{ fontSize: 11, padding: "5px 12px" }} onClick={() => startEdit(t)}>
                  {t.logoUrl ? "EDIT" : "ADD LOGO"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Feedback Tab ──────────────────────────────────────────────────────────────
function FeedbackTab() {
  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg,     setMsg]     = useState("");

  useEffect(() => {
    getFeedback().then(setItems).finally(() => setLoading(false));
  }, []);

  const remove = async (id) => {
    if (!confirm("Delete this feedback?")) return;
    try {
      await deleteFeedback(id);
      setItems(items.filter(f => f._id !== id));
    } catch (err) {
      setMsg(err.message);
    }
  };

  const PAGE_COLORS = { home: "#F5A623", team: "#7C3AED", stats: "#0891B2", leaderboard: "#16A34A" };

  if (loading) return <p style={{ color: COLORS.muted }}>Loading feedback...</p>;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <h2 className="heading" style={{ fontSize: 22, fontWeight: 700 }}>
          FEEDBACK <span style={{ fontSize: 15, color: COLORS.muted, fontWeight: 400 }}>({items.length})</span>
        </h2>
      </div>

      {msg && <p style={{ color: COLORS.danger, fontSize: 13, marginBottom: 12 }}>{msg}</p>}

      {items.length === 0 ? (
        <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: 32, textAlign: "center" }}>
          <p style={{ color: COLORS.muted, fontSize: 14 }}>No feedback submitted yet.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {items.map(f => (
            <div key={f._id} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "14px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="tag" style={{
                    background: (PAGE_COLORS[f.page] || COLORS.muted) + "22",
                    color:      PAGE_COLORS[f.page] || COLORS.muted,
                  }}>
                    {f.page.toUpperCase()}
                  </span>
                  <span style={{ fontSize: 12, color: COLORS.muted }}>
                    {new Date(f.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <button className="btn-danger" style={{ fontSize: 11, padding: "3px 10px" }} onClick={() => remove(f._id)}>
                  DELETE
                </button>
              </div>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: COLORS.text }}>{f.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Shared helpers ────────────────────────────────────────────────────────────
function SectionCard({ title, children }) {
  return (
    <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: 20, marginBottom: 16 }}>
      <p className="heading" style={{ fontSize: 13, fontWeight: 700, color: COLORS.muted, letterSpacing: "0.08em", marginBottom: 14 }}>{title}</p>
      {children}
    </div>
  );
}

function StatusBadge({ open }) {
  return (
    <span className="tag" style={{
      background: open ? COLORS.success + "22" : COLORS.danger + "22",
      color:      open ? COLORS.success : COLORS.danger,
    }}>
      {open ? "OPEN" : "CLOSED"}
    </span>
  );
}
