import { Router } from "express";
import Match from "../models/Match.js";
import Player from "../models/Player.js";
import { requireAdmin } from "../middleware/auth.js";
import { computeAllPlayerPoints } from "../controllers/scoring.js";

const router = Router();

// GET /api/matches — all completed matches (public)
router.get("/", async (req, res) => {
  try {
    const matches = await Match.find()
      .sort({ matchNumber: 1 })
      .populate("teamResults.teamId", "name short color")
      .populate("killEntries.playerId", "name")
      .lean();
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/matches/scores — per-player fantasy points (public)
router.get("/scores", async (req, res) => {
  try {
    const [matches, players] = await Promise.all([
      Match.find().lean(),
      Player.find().lean(),
    ]);

    const pointsMap = computeAllPlayerPoints(matches, players);
    // Convert Map to plain object: { [playerId]: { total, finishes, placement, penalty } }
    const scores = Object.fromEntries(pointsMap);
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/matches — admin submits a completed match
router.post("/", requireAdmin, async (req, res) => {
  try {
    const { matchNumber, label, teamResults, killEntries } = req.body;

    // Validate all 16 teams have positions 1–16
    if (!teamResults || teamResults.length !== 16) {
      return res.status(400).json({ error: "All 16 team positions required" });
    }

    const positions = teamResults.map(r => r.position).sort((a, b) => a - b);
    const expected  = Array.from({ length: 16 }, (_, i) => i + 1);
    if (JSON.stringify(positions) !== JSON.stringify(expected)) {
      return res.status(400).json({ error: "Positions must be 1–16 with no duplicates" });
    }

    const match = await Match.create({ matchNumber, label, teamResults, killEntries });
    res.status(201).json(match);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/matches/:id — admin deletes a match (e.g. entered incorrectly)
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    await Match.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
