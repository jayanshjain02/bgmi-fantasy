import mongoose from "mongoose";

const playerSchema = new mongoose.Schema(
  {
    name:   { type: String, required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
    price:  { type: Number, required: true, min: 1 },
    // Season aggregate stats (updated by admin after each match)
    totalFinishes:   { type: Number, default: 0 },
    totalMatches: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Player", playerSchema);
