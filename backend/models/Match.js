import mongoose from "mongoose";

const teamResultSchema = new mongoose.Schema(
  {
    teamId:   { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
    position: { type: Number, required: true, min: 1, max: 16 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    matchNumber: { type: Number, required: true },
    label:       { type: String, default: "" },
    teamResults: [teamResultSchema],
    completedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model("Match", matchSchema);
