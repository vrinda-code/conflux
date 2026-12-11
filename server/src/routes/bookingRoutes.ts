import { Router } from "express";
import { cancelBooking, createBooking, myBookings } from "../controllers/bookingController";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.use(requireAuth);
router.get("/mine", myBookings);
router.post("/", createBooking);
router.patch("/:id/cancel", cancelBooking);

export default router;
