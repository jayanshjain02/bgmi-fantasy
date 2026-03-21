export function positionPoints(pos) {
  if (pos === 1) return 5;
  if (pos === 2) return 4;
  if (pos <= 4)  return 3;
  if (pos <= 8)  return 2;
  if (pos <= 12) return 1;
  return 0;
}

export function validateTeam(selectedIds, players) {
  const teamCounts = {};
  let budgetUsed = 0;

  selectedIds.forEach(pid => {
    const pidStr = pid.toString();
    const p = players.find(x => x._id.toString() === pidStr);
    if (!p) return;
    budgetUsed += p.price;
    const tid = (p.teamId._id || p.teamId).toString();
    teamCounts[tid] = (teamCounts[tid] || 0) + 1;
  });

  return {
    count:      selectedIds.length,
    budgetUsed,
    budgetLeft: 100 - budgetUsed,
    teamCounts,
    isComplete: selectedIds.length === 11,
    isValid:    selectedIds.length === 11 && budgetUsed <= 100,
  };
}

export function canAddPlayer(player, selectedIds, players) {
  const { count, budgetLeft, teamCounts } = validateTeam(selectedIds, players);
  const tid = (player.teamId._id || player.teamId).toString();
  if (count >= 11)                 return { ok: false, reason: "Team is full" };
  if ((teamCounts[tid] || 0) >= 2) return { ok: false, reason: "Max 2 per team" };
  if (budgetLeft < player.price)   return { ok: false, reason: "Not enough budget" };
  return { ok: true, reason: null };
}
