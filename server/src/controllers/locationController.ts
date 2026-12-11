import { Request, Response } from "express";
import { z } from "zod";
import Location from "../models/Location";

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const locationSchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.string().trim().min(1).max(40),
  category: z.string().trim().min(1).max(40),
  description: z.string().trim().max(300).optional(),
  aliases: z.array(z.string().trim().max(60)).max(10).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  available: z.boolean().optional(),
});

export const getLocations = async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};

  if (typeof req.query.category === "string" && req.query.category) {
    filter.category = req.query.category;
  }

  if (typeof req.query.q === "string" && req.query.q.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim()), "i");
    filter.$or = [{ name: rx }, { aliases: rx }, { type: rx }, { description: rx }];
  }

  const locations = await Location.find(filter).sort({ name: 1 });
  res.json({ success: true, count: locations.length, data: locations });
};

export const getLocation = async (req: Request, res: Response) => {
  const location = await Location.findById(req.params.id);
  if (!location) {
    return res.status(404).json({ success: false, message: "Location not found" });
  }
  res.json({ success: true, data: location });
};

export const createLocation = async (req: Request, res: Response) => {
  const body = locationSchema.parse(req.body);
  const location = await Location.create(body);
  res.status(201).json({ success: true, data: location });
};

export const updateLocation = async (req: Request, res: Response) => {
  const body = locationSchema.partial().parse(req.body);
  const location = await Location.findByIdAndUpdate(req.params.id, body, {
    new: true,
    runValidators: true,
  });
  if (!location) {
    return res.status(404).json({ success: false, message: "Location not found" });
  }
  res.json({ success: true, data: location });
};

export const deleteLocation = async (req: Request, res: Response) => {
  const location = await Location.findByIdAndDelete(req.params.id);
  if (!location) {
    return res.status(404).json({ success: false, message: "Location not found" });
  }
  res.json({ success: true });
};
