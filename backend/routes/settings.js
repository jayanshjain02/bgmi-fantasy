import { Router } from "express";
import Settings from "../models/Settings.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET /api/settings — public: check if registration is open
router.get("/", async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/settings — admin: update settings
router.patch("/", requireAdmin, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});

    const allowed = ["registrationOpen", "tournamentName"];
    allowed.forEach(key => {
      if (req.body[key] !== undefined) settings[key] = req.body[key];
    });

    await settings.save();
    res.json(settings);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
