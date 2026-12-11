import { Response } from "express";
import { z } from "zod";
import { AuthedRequest } from "../middleware/auth";
import Booking from "../models/Booking";
import Resource from "../models/Resource";
import { activeSeatsByResource } from "./resourceController";

const createSchema = z.object({
  resourceId: z.string().min(1),
  seats: z.number().int().min(1).max(10).default(1),
});

export const createBooking = async (req: AuthedRequest, res: Response) => {
  const { resourceId, seats } = createSchema.parse(req.body);

  const resource = await Resource.findById(resourceId);
  if (!resource) {
    return res.status(404).json({ success: false, message: "Resource not found" });
  }
  if (!resource.available) {
    return res
      .status(409)
      .json({ success: false, message: "This resource is currently unavailable" });
  }

  const already = await Booking.findOne({
    user: req.user!.id,
    resource: resource.id,
    status: "active",
  });
  if (already) {
    return res
      .status(409)
      .json({ success: false, message: "You already have an active booking for this" });
  }

  const taken = (await activeSeatsByResource()).get(resource.id) ?? 0;
  if (taken + seats > resource.capacity) {
    return res.status(409).json({
      success: false,
      message: `Only ${Math.max(0, resource.capacity - taken)} left`,
    });
  }

  const booking = await Booking.create({
    user: req.user!.id,
    resource: resource.id,
    seats,
  });
  res.status(201).json({ success: true, data: booking });
};

export const myBookings = async (req: AuthedRequest, res: Response) => {
  const bookings = await Booking.find({ user: req.user!.id })
    .populate("resource", "name type location")
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, data: bookings });
};

export const cancelBooking = async (req: AuthedRequest, res: Response) => {
  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, user: req.user!.id, status: "active" },
    { status: "cancelled" },
    { new: true }
  );
  if (!booking) {
    return res.status(404).json({ success: false, message: "Active booking not found" });
  }
  res.json({ success: true, data: booking });
};
