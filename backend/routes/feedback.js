import { Router } from "express";
import Feedback from "../models/Feedback.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

// POST /api/feedback — anyone can submit (no auth required)
router.post("/", async (req, res) => {
  try {
    const { message, page } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }
    if (message.trim().length > 250) {
      return res.status(400).json({ error: "Message must be 250 characters or less" });
    }
    if (!page?.trim()) {
      return res.status(400).json({ error: "Page is required" });
    }

    const feedback = await Feedback.create({ message: message.trim(), page: page.trim() });
    res.status(201).json({ success: true, id: feedback._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/feedback — admin only: list all feedback
router.get("/", requireAdmin, async (req, res) => {
  try {
    const items = await Feedback.find().sort({ createdAt: -1 }).lean();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/feedback/:id — admin only
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    await Feedback.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
