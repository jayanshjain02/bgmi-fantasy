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
 * Given all matches and all players, computes base fantasy points per player.
 * Includes: placement points + kill points - 1 per match with 0 finishes.
 * Returns Map<playerId(string), points>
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

    // Build kill lookup: playerId → finishes this match
    const killMap = new Map();
    for (const ke of match.killEntries) {
      killMap.set(ke.playerId.toString(), ke.finishes);
    }

    // Award placement points + kill points + 0-kill penalty
    for (const player of players) {
      const id  = player._id.toString();
      const pos = teamPos.get(player.teamId.toString());
      if (pos === undefined) continue;

      let earned = positionPoints(pos);

      const finishes = killMap.get(id) || 0;
      earned += finishes;

      // -1 point if player got 0 finishes in this match
      if (finishes === 0) earned -= 1;

      points.set(id, (points.get(id) || 0) + earned);
    }
  }

  return points;
}

/**
 * Calculates total score for a user's team.
 * Captain's points are doubled (2x multiplier).
 *
 * @param {string[]} playerIds  - Array of player ID strings
 * @param {Map}      pointsMap  - Map of playerId → base points
 * @param {string}   captainId  - Player ID of the captain
 */
export function calcTeamScore(playerIds, pointsMap, captainId = null) {
  return playerIds.reduce((sum, id) => {
    const base = pointsMap.get(id) || 0;
    const multiplier = captainId && id === captainId.toString() ? 2 : 1;
    return sum + base * multiplier;
  }, 0);
}
