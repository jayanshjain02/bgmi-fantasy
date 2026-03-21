import mongoose from "mongoose";

// Singleton document — only one settings record ever exists
const settingsSchema = new mongoose.Schema(
  {
    registrationOpen: { type: Boolean, default: true },
    tournamentName:   { type: String, default: "BGMI Esports Circuit 2025" },
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);
