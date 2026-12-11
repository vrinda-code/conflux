import { Router } from "express";
import { createAlert, getAlerts, resolveAlert } from "../controllers/alertController";
import { requireAdmin, requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", getAlerts);
router.post("/", requireAuth, requireAdmin, createAlert);
router.patch("/:id/resolve", requireAuth, requireAdmin, resolveAlert);

export default router;
