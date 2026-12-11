import { Request, Response } from "express";
import { z } from "zod";
import Booking from "../models/Booking";
import Resource from "../models/Resource";

// Seats currently held by active bookings, keyed by resource id.
export const activeSeatsByResource = async () => {
  const rows = await Booking.aggregate<{ _id: unknown; seats: number }>([
    { $match: { status: "active" } },
    { $group: { _id: "$resource", seats: { $sum: "$seats" } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.seats]));
};

export const getResources = async (_req: Request, res: Response) => {
  const [resources, taken] = await Promise.all([
    Resource.find().sort({ name: 1 }),
    activeSeatsByResource(),
  ]);

  const data = resources.map((r) => {
    const booked = taken.get(r.id) ?? 0;
    return {
      ...r.toObject(),
      booked,
      seatsLeft: Math.max(0, r.capacity - booked),
    };
  });

  res.json({ success: true, count: data.length, data });
};

const updateSchema = z.object({
  available: z.boolean().optional(),
  location: z.string().trim().min(1).max(80).optional(),
  capacity: z.number().int().min(1).max(500).optional(),
});

export const updateResource = async (req: Request, res: Response) => {
  const body = updateSchema.parse(req.body);
  const resource = await Resource.findByIdAndUpdate(req.params.id, body, {
    new: true,
    runValidators: true,
  });
  if (!resource) {
    return res.status(404).json({ success: false, message: "Resource not found" });
  }
  res.json({ success: true, data: resource });
};
