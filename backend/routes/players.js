import { Router } from "express";
import Player from "../models/Player.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

// ── Public ────────────────────────────────────────────────────────────────────

// GET /api/players — all players with their team populated
router.get("/", async (req, res) => {
  try {
    const players = await Player.find().populate("teamId", "name short color").lean();
    res.json(players);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Admin only ────────────────────────────────────────────────────────────────

// POST /api/players — create a new player
router.post("/", requireAdmin, async (req, res) => {
  try {
    const player = await Player.create(req.body);
    const populated = await player.populate("teamId", "name short color");
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/players/:id — update player details (name, price, stats)
router.patch("/:id", requireAdmin, async (req, res) => {
  try {
    const allowed = ["name", "price", "totalFinishes", "totalMatches", "teamId"];
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([k]) => allowed.includes(k))
    );

    const player = await Player.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate("teamId", "name short color");

    if (!player) return res.status(404).json({ error: "Player not found" });
    res.json(player);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/players/:id
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    await Player.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
