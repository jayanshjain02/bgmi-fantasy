import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    message: { type: String, required: true, maxlength: 250, trim: true },
    page:    { type: String, required: true }, // which page it was submitted from
  },
  { timestamps: true }
);

export default mongoose.model("Feedback", feedbackSchema);
