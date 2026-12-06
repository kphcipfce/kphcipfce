import DrrPlan from "../models/DrrPlan.js";
import Member from "../models/Member.js";
import ActivityRecord from "../models/ActivityRecord.js";
import { logAction } from "../middleware/audit.js";
import { isWeekExpired } from "../utils/weekExpiry.js";

// Super Admin sees every DRR plan in full. A social mobilizer sees only plans that name them
// personally, with weeks they've already submitted (or whose date has passed) removed.
// Occupancy is per DRR plan only — a regular team submission in the same calendar week
// doesn't block a DRR one, and vice versa.
export async function listDrrPlans(req, res) {
  if (req.user.role === "super_admin") {
    const plans = await DrrPlan.find({})
      .populate({ path: "members", select: "name team", populate: { path: "team", select: "name" } })
      .populate("createdBy", "name")
      .sort("-createdAt");
    return res.json(plans);
  }

  const plans = await DrrPlan.find({ members: req.user._id }).populate("createdBy", "name").sort("createdAt").lean();

  const occupied = await ActivityRecord.find({
    submittedBy: req.user._id,
    planModel: "DrrPlan",
    status: { $in: ["submitted", "verified", "flagged"] },
    plan: { $in: plans.map((p) => p._id) },
  }).select("planWeek");
  const occupiedWeekIds = new Set(occupied.map((a) => String(a.planWeek)));

  for (const plan of plans) {
    plan.weeks = plan.weeks.filter((w) => !occupiedWeekIds.has(String(w._id)) && !isWeekExpired(w.date));
    delete plan.members; // a mobilizer doesn't need the full assignee list
  }
  res.json(plans);
}

export async function createDrrPlan(req, res) {
  const { month, year, weeks, members } = req.body;
  if (!month || month < 1 || month > 12 || !year) {
    return res.status(400).json({ error: "Valid month (1-12) and year required" });
  }
  if (!Array.isArray(weeks) || weeks.length === 0 || weeks.some((w) => !w.weekNumber || !w.date || !w.dayOfWeek)) {
    return res.status(400).json({ error: "At least one week with a week number, date, and day of week required" });
  }
  if (weeks.some((w) => !Number.isInteger(Number(w.weekNumber)) || Number(w.weekNumber) < 1 || Number(w.weekNumber) > 18)) {
    return res.status(400).json({ error: "Week number must be between 1 and 18" });
  }
  if (!Array.isArray(members) || members.length === 0) {
    return res.status(400).json({ error: "At least one social mobilizer must be assigned" });
  }

  const found = await Member.find({ _id: { $in: members }, role: "member" });
  if (found.length !== members.length) return res.status(400).json({ error: "One or more social mobilizers not found" });

  const normalizedWeeks = weeks.map((w) => ({ weekNumber: Number(w.weekNumber), date: w.date, dayOfWeek: w.dayOfWeek }));

  const plan = await DrrPlan.create({ month, year, weeks: normalizedWeeks, members, createdBy: req.user._id });
  await logAction(req.user._id, "create", "DrrPlan", plan._id, { month, year, members });
  res.status(201).json(plan);
}

// Same rule as the other plan types: blocked while activity records reference it.
export async function deleteDrrPlan(req, res) {
  const plan = await DrrPlan.findById(req.params.id);
  if (!plan) return res.status(404).json({ error: "Not found" });

  const inUse = await ActivityRecord.exists({ plan: plan._id });
  if (inUse) return res.status(400).json({ error: "Cannot delete a plan that has activity records referencing it" });

  await plan.deleteOne();
  await logAction(req.user._id, "delete", "DrrPlan", plan._id, { month: plan.month, year: plan.year });
  res.status(204).end();
}
