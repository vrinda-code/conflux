import { Router } from "express";
import rateLimit from "express-rate-limit";
import { chat } from "../controllers/chatController";

const router = Router();

// The chat endpoint spends API credits, so keep it on a leash.
router.use(rateLimit({ windowMs: 60_000, limit: 15, standardHeaders: true, legacyHeaders: false }));
router.post("/", chat);

export default router;
