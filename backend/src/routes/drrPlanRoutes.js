import { Router } from "express";
import { listDrrPlans, createDrrPlan, deleteDrrPlan } from "../controllers/drrPlanController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();
router.use(requireAuth);
router.get("/", asyncHandler(listDrrPlans));
router.post("/", requireRole("super_admin"), asyncHandler(createDrrPlan));
router.delete("/:id", requireRole("super_admin"), asyncHandler(deleteDrrPlan));

export default router;
