/**
 * Tier-based finish points.
 * 0–5 → 5pts, 6–10 → 10, 11–15 → 15, 16–20 → 20,
 * 21–25 → 25, 26–30 → 30, 31+ → 35
 */
export function finishTierPoints(totalFinishes) {
  if (totalFinishes <= 5)  return 5;
  if (totalFinishes <= 10) return 10;
  if (totalFinishes <= 15) return 15;
  if (totalFinishes <= 20) return 20;
  if (totalFinishes <= 25) return 25;
  if (totalFinishes <= 30) return 30;
  return 35;
}

/**
 * Placement points for a single match position (1–16).
 */
export function positionPoints(pos) {
  if (pos === 1) return 5;
  if (pos === 2) return 4;
  if (pos <= 4)  return 3;
  if (pos <= 8)  return 2;
  if (pos <= 12) return 1;
  return 0;
}

/**
 * Compute all player points from:
 *   - matches: array of placement matches (teamResults per match)
 *   - players: all Player documents
 *   - finishEntries: aggregated finish data per player (once, total)
 *
 * Returns Map<playerId(string), { total, finishPts, placement, finishes, contribution }>
 */
export function computeAllPlayerPoints(matches, players, finishEntries = []) {
  const points = new Map();
  players.forEach(p => points.set(p._id.toString(), {
    total:        0,
    finishPts:    0,
    placement:    0,
    finishes:     0,
    contribution: 0,
  }));

  // Build finish entry lookup: playerId → { totalFinishes, contribution }
  const finishMap = new Map();
  for (const fe of finishEntries) {
    finishMap.set(fe.playerId.toString(), {
      totalFinishes: fe.totalFinishes,
      contribution:  fe.contribution,
    });
  }

  // Sum placement points across all matches
  for (const match of matches) {
    const teamPos = new Map();
    for (const tr of match.teamResults) {
      teamPos.set(tr.teamId.toString(), tr.position);
    }

    for (const player of players) {
      const id  = player._id.toString();
      const pos = teamPos.get(player.teamId.toString());
      if (pos === undefined) continue;

      const posPts = positionPoints(pos);
      const prev   = points.get(id);
      points.set(id, { ...prev, placement: prev.placement + posPts });
    }
  }

  // Add tier-based finish points
  for (const player of players) {
    const id      = player._id.toString();
    const fe      = finishMap.get(id);
    const prev    = points.get(id);
    const finPts  = fe ? finishTierPoints(fe.totalFinishes) : 0;

    points.set(id, {
      ...prev,
      finishPts:    finPts,
      finishes:     fe?.totalFinishes  || 0,
      contribution: fe?.contribution   || 0,
      total:        prev.placement + finPts,
    });
  }

  return points;
}

export function calcTeamScore(playerIds, pointsMap, captainId = null) {
  return playerIds.reduce((sum, id) => {
    const entry = pointsMap.get(id);
    const base  = entry ? entry.total : 0;
    const multiplier = captainId && id === captainId.toString() ? 2 : 1;
    return sum + base * multiplier;
  }, 0);
}
