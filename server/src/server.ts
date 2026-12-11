import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/error";
import alertRoutes from "./routes/alertRoutes";
import authRoutes from "./routes/authRoutes";
import bookingRoutes from "./routes/bookingRoutes";
import chatRoutes from "./routes/chatRoutes";
import locationRoutes from "./routes/locationRoutes";
import resourceRoutes from "./routes/resourceRoutes";
import statsRoutes from "./routes/statsRoutes";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientUrl.split(",") }));
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "conflux-api",
    message: "Conflux backend is running",
    ai: env.anthropicKey ? "claude" : "fallback",
  });
});

app.use(
  "/api/auth",
  rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false })
);
app.use("/api/auth", authRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/chat", chatRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  app.listen(env.port, () => {
    console.log(`Conflux API running on http://localhost:${env.port}`);
    console.log(`AI assistant: ${env.anthropicKey ? `Claude (${env.anthropicModel})` : "fallback mode (no ANTHROPIC_API_KEY)"}`);
  });
};

startServer();
