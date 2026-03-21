import mongoose from "mongoose";

const teamSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true },
    short:   { type: String, required: true, maxlength: 4 },
    color:   { type: String, required: true },
    logoUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Team", teamSchema);
