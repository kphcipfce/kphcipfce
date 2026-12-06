import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import districtRoutes from "./routes/districtRoutes.js";
import memberRoutes from "./routes/memberRoutes.js";
import executiveRoutes from "./routes/executiveRoutes.js";
import districtCoordinatorRoutes from "./routes/districtCoordinatorRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import facilityRoutes from "./routes/facilityRoutes.js";
import socialMobilizerPlanRoutes from "./routes/socialMobilizerPlanRoutes.js";
import drrPlanRoutes from "./routes/drrPlanRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import coordinatorPlanRoutes from "./routes/coordinatorPlanRoutes.js";
import coordinatorActivityRoutes from "./routes/coordinatorActivityRoutes.js";
import grmPlanRoutes from "./routes/grmPlanRoutes.js";
import grmActivityRoutes from "./routes/grmActivityRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import monitoringPlanRoutes from "./routes/monitoringPlanRoutes.js";
import monitoringVisitRoutes from "./routes/monitoringVisitRoutes.js";
import kapPlanRoutes from "./routes/kapPlanRoutes.js";
import kapSurveyRoutes from "./routes/kapSurveyRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/districts", districtRoutes);
app.use("/api/members", memberRoutes);
app.use("/api/executives", executiveRoutes);
app.use("/api/district-coordinators", districtCoordinatorRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/facilities", facilityRoutes);
app.use("/api/mobilizer-plans", socialMobilizerPlanRoutes);
app.use("/api/drr-plans", drrPlanRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/coordinator-plans", coordinatorPlanRoutes);
app.use("/api/coordinator-activities", coordinatorActivityRoutes);
app.use("/api/grm-plans", grmPlanRoutes);
app.use("/api/grm-activities", grmActivityRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/audit-logs", auditRoutes);
app.use("/api/monitoring-plans", monitoringPlanRoutes);
app.use("/api/monitoring-visits", monitoringVisitRoutes);
app.use("/api/kap-plans", kapPlanRoutes);
app.use("/api/kap-surveys", kapSurveyRoutes);

app.get("/api/health", (req, res) => res.json({ ok: true }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // A raw Mongo duplicate-key error's message is DB internals, not something to show a
  // user — every unique-field collision (email, district name, ...) is normalized here
  // once, rather than patched in each controller that creates a document.
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    return res.status(409).json({ error: `That ${field} is already in use` });
  }
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`KP HCIP API listening on :${PORT}`)))
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
