/**
 * Returns placement points for a finishing position (1–16).
 * 1st=5, 2nd=4, 3rd/4th=3, 5th–8th=2, 9th–12th=1, 13th–16th=0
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
 * Given all matches and all players, computes detailed fantasy points per player.
 * Returns Map<playerId(string), { total, finishes, placement, penalty }>
 */
export function computeAllPlayerPoints(matches, players) {
  const points = new Map();
  players.forEach(p => points.set(p._id.toString(), { total: 0, finishes: 0, placement: 0, penalty: 0 }));

  for (const match of matches) {
    const teamPos = new Map();
    for (const tr of match.teamResults) {
      teamPos.set(tr.teamId.toString(), tr.position);
    }

    const killMap = new Map();
    for (const ke of match.killEntries) {
      killMap.set(ke.playerId.toString(), ke.finishes);
    }

    for (const player of players) {
      const id  = player._id.toString();
      const pos = teamPos.get(player.teamId.toString());
      if (pos === undefined) continue;

      const posPts    = positionPoints(pos);
      const finishes  = killMap.get(id) || 0;
      const penalty   = finishes === 0 ? -1 : 0;
      const earned    = posPts + finishes + penalty;

      const prev = points.get(id) || { total: 0, finishes: 0, placement: 0, penalty: 0 };
      points.set(id, {
        total:     prev.total     + earned,
        finishes:  prev.finishes  + finishes,
        placement: prev.placement + posPts,
        penalty:   prev.penalty   + penalty,
      });
    }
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
