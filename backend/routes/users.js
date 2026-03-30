import { Router } from "express";
import User        from "../models/User.js";
import Player      from "../models/Player.js";
import Match       from "../models/Match.js";
import FinishEntry from "../models/FinishEntry.js";
import Settings    from "../models/Settings.js";
import { requireUser, requireAdmin } from "../middleware/auth.js";
import { computeAllPlayerPoints, calcTeamScore } from "../controllers/scoring.js";

const router = Router();

// GET /api/users/me — get current user's saved team
router.get("/me", requireUser, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).lean();
    // Return 401 so frontend clears the session and redirects to login
    if (!user) return res.status(401).json({ error: "Account no longer exists" });
    res.json({ team: user.team, captain: user.captain, teamSaved: user.teamSaved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/users/team — save the user's team of 11
router.post("/team", requireUser, async (req, res) => {
  try {
    const settings = await Settings.findOne();
    if (settings && !settings.registrationOpen) {
      return res.status(403).json({ error: "Team registration is currently closed" });
    }

    const { playerIds, captainId } = req.body;

    if (!Array.isArray(playerIds) || playerIds.length !== 11) {
      return res.status(400).json({ error: "Team must have exactly 11 players" });
    }
    if (!captainId) {
      return res.status(400).json({ error: "You must select a captain" });
    }
    if (!playerIds.map(id => id.toString()).includes(captainId.toString())) {
      return res.status(400).json({ error: "Captain must be in your team" });
    }

    const players = await Player.find({ _id: { $in: playerIds } }).lean();
    if (players.length !== 11) {
      return res.status(400).json({ error: "One or more player IDs are invalid" });
    }

    const totalPrice = players.reduce((s, p) => s + p.price, 0);
    if (totalPrice > 100) {
      return res.status(400).json({ error: `Budget exceeded: ${totalPrice}/100` });
    }

    const teamCount = {};
    for (const p of players) {
      const tid = p.teamId.toString();
      teamCount[tid] = (teamCount[tid] || 0) + 1;
      if (teamCount[tid] > 2) {
        return res.status(400).json({ error: "Max 2 players from the same team" });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { team: playerIds, captain: captainId, teamSaved: true },
      { new: true }
    );

    res.json({ team: user.team, captain: user.captain, teamSaved: user.teamSaved });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/leaderboard — ranked list of all users by score
router.get("/leaderboard", async (req, res) => {
  try {
    const [users, matches, players, finishEntries] = await Promise.all([
      User.find({ teamSaved: true }).lean(),
      Match.find().lean(),
      Player.find().lean(),
      FinishEntry.find().lean(),
    ]);

    const pointsMap = computeAllPlayerPoints(matches, players, finishEntries);

    const ranked = users
      .map(u => ({
        username: u.username,
        score:    calcTeamScore(
          u.team.map(id => id.toString()),
          pointsMap,
          u.captain?.toString()
        ),
      }))
      .sort((a, b) => b.score - a.score);

    res.json(ranked);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/users/:username — admin: delete a user account entirely
router.delete("/:username", requireAdmin, async (req, res) => {
  try {
    const user = await User.findOneAndDelete({ username: req.params.username });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ success: true, username: req.params.username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
router.get("/:username/team", async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username }).lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    if (!user.teamSaved) return res.status(404).json({ error: "This user has not saved a team" });

    const players = await Player.find({ _id: { $in: user.team } })
      .populate("teamId", "name short color")
      .lean();

    res.json({ username: user.username, captain: user.captain?.toString() || null, players });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/users/:username/team — admin: clear a user's saved team
router.delete("/:username/team", requireAdmin, async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { username: req.params.username },
      { team: [], teamSaved: false },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ success: true, username: user.username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users — admin: list all users
router.get("/", requireAdmin, async (req, res) => {
  try {
    const users = await User.find().lean();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
