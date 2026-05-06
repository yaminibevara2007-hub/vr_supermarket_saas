import mongoose from "mongoose";

const AnnouncementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    category: {
      type: String,
      enum: ["General", "Offer", "Important", "Event"],
      default: "Offer",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Announcement || mongoose.model("Announcement", AnnouncementSchema);
