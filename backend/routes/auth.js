import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = Router();

// ── User: register or login by username (no password for users) ──────────────
router.post("/user/login", async (req, res) => {
  try {
    const { username } = req.body;
    if (!username?.trim()) {
      return res.status(400).json({ error: "Username required" });
    }

    let user = await User.findOne({ username: username.trim() });
    const isNew = !user;
    if (!user) {
      user = await User.create({ username: username.trim() });
    }

    const token = jwt.sign(
      { userId: user._id, username: user.username, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token, username: user.username, teamSaved: user.teamSaved, isNew });
  } catch (err) {
    if (err.code === 11000) {
      // Duplicate key race condition — user already exists, just fetch
      const user = await User.findOne({ username: req.body.username.trim() });
      const token = jwt.sign(
        { userId: user._id, username: user.username, role: "user" },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
      );
      return res.json({ token, username: user.username, teamSaved: user.teamSaved });
    }
    res.status(500).json({ error: err.message });
  }
});

// ── Admin: login with env credentials ────────────────────────────────────────
router.post("/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (
    username !== process.env.ADMIN_USERNAME ||
    password !== process.env.ADMIN_PASSWORD
  ) {
    return res.status(401).json({ error: "Invalid admin credentials" });
  }

  const token = jwt.sign(
    { role: "admin" },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );

  res.json({ token });
});

export default router;
