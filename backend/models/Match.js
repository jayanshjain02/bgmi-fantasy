import mongoose from "mongoose";

// Placement of each team in a single match
const teamResultSchema = new mongoose.Schema(
  {
    teamId:   { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
    position: { type: Number, required: true, min: 1, max: 16 },
  },
  { _id: false }
);

// Kill tally per player in a single match
const killEntrySchema = new mongoose.Schema(
  {
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true },
    finishes:    { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchNumber:  { type: Number, required: true },
    label:        { type: String, default: "" }, // e.g. "Day 1 – Match 3"
    teamResults:  [teamResultSchema],
    killEntries:  [killEntrySchema],
    completedAt:  { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model("Match", matchSchema);
