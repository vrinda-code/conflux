import { Request, Response } from "express";
import Alert from "../models/Alert";
import Booking from "../models/Booking";
import Location from "../models/Location";
import Resource from "../models/Resource";

export const getStats = async (_req: Request, res: Response) => {
  const [locations, availableLocations, resources, availableResources, alerts, bookings] =
    await Promise.all([
      Location.countDocuments(),
      Location.countDocuments({ available: true }),
      Resource.countDocuments(),
      Resource.countDocuments({ available: true }),
      Alert.countDocuments({ active: true }),
      Booking.countDocuments({ status: "active" }),
    ]);

  const total = locations + resources;
  // Health = share of locations + resources currently marked available.
  const health =
    total === 0
      ? 100
      : Math.round(((availableLocations + availableResources) / total) * 1000) / 10;

  res.json({
    success: true,
    data: {
      locations,
      availableLocations,
      resources,
      availableResources,
      activeAlerts: alerts,
      activeBookings: bookings,
      health,
    },
  });
};
