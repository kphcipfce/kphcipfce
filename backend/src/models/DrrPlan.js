import mongoose from "mongoose";

const weekEntrySchema = new mongoose.Schema({
  weekNumber: { type: Number, required: true },
  date: { type: Date, required: true },
  dayOfWeek: { type: String, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], required: true },
});

// Same shape as SocialMobilizerPlan, but DRR activities (flood awareness / earthquake shakeout
// drills) are assigned to individual social mobilizers rather than to whole teams — so this
// holds `members`, not `teams`. Submissions land in ActivityRecord with planModel "DrrPlan".
const drrPlanSchema = new mongoose.Schema(
  {
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    weeks: {
      type: [weekEntrySchema],
      validate: { validator: (v) => v.length > 0, message: "A plan needs at least one week" },
    },
    members: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Member" }],
      validate: { validator: (v) => v.length > 0, message: "A plan must be assigned to at least one social mobilizer" },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("DrrPlan", drrPlanSchema);
