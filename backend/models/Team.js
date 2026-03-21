import mongoose from "mongoose";

const teamSchema = new mongoose.Schema(
  {
    name:  { type: String, required: true },
    short: { type: String, required: true, maxlength: 5 },
    color: { type: String, required: true }, // hex color for UI
  },
  { timestamps: true }
);

export default mongoose.model("Team", teamSchema);
