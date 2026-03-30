import mongoose from "mongoose";

/**
 * Stores aggregated finish data per player across ALL matches.
 * Entered once by admin after tournament completes.
 */
const finishEntrySchema = new mongoose.Schema(
  {
    playerId:       { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true, unique: true },
    totalFinishes:  { type: Number, required: true, min: 0, default: 0 },
    contribution:   { type: Number, required: true, min: 0, max: 100, default: 0 }, // percentage
  },
  { timestamps: true }
);

export default mongoose.model("FinishEntry", finishEntrySchema);
