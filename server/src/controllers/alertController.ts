import { Request, Response } from "express";
import { z } from "zod";
import Alert from "../models/Alert";

const alertSchema = z.object({
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(500),
  severity: z.enum(["info", "warning", "critical"]).default("info"),
});

export const getAlerts = async (_req: Request, res: Response) => {
  const alerts = await Alert.find({ active: true }).sort({ createdAt: -1 });
  res.json({ success: true, count: alerts.length, data: alerts });
};

export const createAlert = async (req: Request, res: Response) => {
  const alert = await Alert.create(alertSchema.parse(req.body));
  res.status(201).json({ success: true, data: alert });
};

export const resolveAlert = async (req: Request, res: Response) => {
  const alert = await Alert.findByIdAndUpdate(
    req.params.id,
    { active: false },
    { new: true }
  );
  if (!alert) {
    return res.status(404).json({ success: false, message: "Alert not found" });
  }
  res.json({ success: true, data: alert });
};
