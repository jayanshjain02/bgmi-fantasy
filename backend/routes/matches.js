import { Router } from "express";
import Match       from "../models/Match.js";
import FinishEntry from "../models/FinishEntry.js";
import Player      from "../models/Player.js";
import { requireAdmin } from "../middleware/auth.js";
import { computeAllPlayerPoints } from "../controllers/scoring.js";

const router = Router();

// GET /api/matches — all placement matches
router.get("/", async (req, res) => {
  try {
    const matches = await Match.find()
      .sort({ matchNumber: 1 })
      .populate("teamResults.teamId", "name short color")
      .lean();
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/matches/scores — full scoring breakdown per player
router.get("/scores", async (req, res) => {
  try {
    const [matches, players, finishEntries] = await Promise.all([
      Match.find().lean(),
      Player.find().lean(),
      FinishEntry.find().lean(),
    ]);
    const pointsMap = computeAllPlayerPoints(matches, players, finishEntries);
    res.json(Object.fromEntries(pointsMap));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/matches — admin adds a placement match
router.post("/", requireAdmin, async (req, res) => {
  try {
    const { matchNumber, label, teamResults } = req.body;
    if (!teamResults || teamResults.length !== 16) {
      return res.status(400).json({ error: "All 16 team positions required" });
    }
    const positions = teamResults.map(r => r.position).sort((a, b) => a - b);
    const expected  = Array.from({ length: 16 }, (_, i) => i + 1);
    if (JSON.stringify(positions) !== JSON.stringify(expected)) {
      return res.status(400).json({ error: "Positions must be 1–16 with no duplicates" });
    }
    const match = await Match.create({ matchNumber, label, teamResults });
    res.status(201).json(match);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/matches/:id
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    await Match.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/matches/finishes — get all finish entries
router.get("/finishes", async (req, res) => {
  try {
    const entries = await FinishEntry.find()
      .populate("playerId", "name teamId")
      .lean();
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/matches/finishes — admin saves aggregated finish data (upsert per player)
router.post("/finishes", requireAdmin, async (req, res) => {
  try {
    const { entries } = req.body; // [{ playerId, totalFinishes, contribution }]
    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: "entries array required" });
    }
    const ops = entries.map(e => ({
      updateOne: {
        filter: { playerId: e.playerId },
        update: { $set: { totalFinishes: e.totalFinishes, contribution: e.contribution } },
        upsert: true,
      },
    }));
    await FinishEntry.bulkWrite(ops);
    res.json({ success: true, count: entries.length });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
