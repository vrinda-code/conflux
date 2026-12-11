import { Router } from "express";
import {
  createLocation,
  deleteLocation,
  getLocation,
  getLocations,
  updateLocation,
} from "../controllers/locationController";
import { requireAdmin, requireAuth } from "../middleware/auth";

const router = Router();

router.get("/", getLocations);
router.get("/:id", getLocation);
router.post("/", requireAuth, requireAdmin, createLocation);
router.patch("/:id", requireAuth, requireAdmin, updateLocation);
router.delete("/:id", requireAuth, requireAdmin, deleteLocation);

export default router;
