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
 * Given all matches and all players, computes total fantasy points per player.
 * Returns Map<playerId(string), points>
 *
 * @param {Array} matches   - Match documents (populated teamResults + killEntries)
 * @param {Array} players   - Player documents with teamId
 */
export function computeAllPlayerPoints(matches, players) {
  const points = new Map();
  players.forEach(p => points.set(p._id.toString(), 0));

  for (const match of matches) {
    // Build position lookup: teamId → position
    const teamPos = new Map();
    for (const tr of match.teamResults) {
      teamPos.set(tr.teamId.toString(), tr.position);
    }

    // Award placement points to every player based on their team's finish
    for (const player of players) {
      const pos = teamPos.get(player.teamId.toString());
      if (pos !== undefined) {
        const id = player._id.toString();
        points.set(id, (points.get(id) || 0) + positionPoints(pos));
      }
    }

    // Award kill points
    for (const ke of match.killEntries) {
      const id = ke.playerId.toString();
      if (points.has(id)) {
        points.set(id, points.get(id) + ke.kills);
      }
    }
  }

  return points;
}

/**
 * Calculates total score for a user's team (array of player ID strings).
 */
export function calcTeamScore(playerIds, pointsMap) {
  return playerIds.reduce((sum, id) => sum + (pointsMap.get(id) || 0), 0);
}
