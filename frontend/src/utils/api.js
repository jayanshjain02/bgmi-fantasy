const BASE = import.meta.env.VITE_API_URL || "";

function getToken() {
  return localStorage.getItem("bgmi_token");
}

function getAdminToken() {
  return localStorage.getItem("bgmi_admin_token");
}

async function request(path, options = {}, useAdmin = false) {
  const token = useAdmin ? getAdminToken() : getToken();
  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json();

  // If user token is invalid (deleted account), clear session and reload to login
  if (res.status === 401 && !useAdmin) {
    localStorage.removeItem("bgmi_token");
    localStorage.removeItem("bgmi_username");
    localStorage.removeItem("bgmi_team");
    window.location.reload();
    return;
  }

  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export const loginUser  = (username)           => request("/auth/user/login",  { method: "POST", body: JSON.stringify({ username }) });
export const loginAdmin = (username, password) => request("/auth/admin/login", { method: "POST", body: JSON.stringify({ username, password }) });

// ── Settings ──────────────────────────────────────────────────────────────────
export const getSettings    = ()       => request("/settings");
export const updateSettings = (updates) => request("/settings", { method: "PATCH", body: JSON.stringify(updates) }, true);

// ── Teams ─────────────────────────────────────────────────────────────────────
export const getTeams   = ()           => request("/teams");
export const createTeam = (data)       => request("/teams",      { method: "POST",  body: JSON.stringify(data) }, true);
export const updateTeam = (id, data)   => request(`/teams/${id}`, { method: "PATCH", body: JSON.stringify(data) }, true);
export const deleteTeam = (id)         => request(`/teams/${id}`, { method: "DELETE" }, true);

// ── Players ───────────────────────────────────────────────────────────────────
export const getPlayers   = ()         => request("/players");
export const createPlayer = (data)     => request("/players",       { method: "POST",   body: JSON.stringify(data) }, true);
export const updatePlayer = (id, data) => request(`/players/${id}`, { method: "PATCH",  body: JSON.stringify(data) }, true);
export const deletePlayer = (id)       => request(`/players/${id}`, { method: "DELETE" }, true);

// ── Matches ───────────────────────────────────────────────────────────────────
export const getMatches        = ()       => request("/matches");
export const getScores         = ()       => request("/matches/scores");
export const createMatch       = (data)   => request("/matches", { method: "POST", body: JSON.stringify(data) }, true);
export const deleteMatch       = (id)     => request(`/matches/${id}`, { method: "DELETE" }, true);
export const getFinishEntries  = ()       => request("/matches/finishes");
export const saveFinishEntries = (entries) => request("/matches/finishes", { method: "POST", body: JSON.stringify({ entries }) }, true);

// ── Feedback ──────────────────────────────────────────────────────────────────
export const submitFeedback = (message, page) => request("/feedback", { method: "POST", body: JSON.stringify({ message, page }) });
export const getFeedback    = ()              => request("/feedback", {}, true);
export const deleteFeedback = (id)            => request(`/feedback/${id}`, { method: "DELETE" }, true);
export const getMyTeam       = ()          => request("/users/me");
export const saveTeam        = (playerIds, captainId) => request("/users/team", { method: "POST", body: JSON.stringify({ playerIds, captainId }) });
export const getLeaderboard  = ()          => request("/users/leaderboard");
export const getUserTeam     = (username)  => request(`/users/${encodeURIComponent(username)}/team`);
export const deleteUserTeam  = (username)  => request(`/users/${encodeURIComponent(username)}/team`, { method: "DELETE" }, true);
export const deleteUser      = (username)  => request(`/users/${encodeURIComponent(username)}`, { method: "DELETE" }, true);
export const getAllUsers      = ()          => request("/users", {}, true);
