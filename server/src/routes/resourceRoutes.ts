import { Router } from "express";
import { getResources, updateResource } from "../controllers/resourceController";
import { requireAdmin, requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", getResources);
router.patch("/:id", requireAuth, requireAdmin, updateResource);

export default router;
