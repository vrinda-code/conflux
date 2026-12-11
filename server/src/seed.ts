import bcrypt from "bcrypt";
import connectDB from "./config/db";
import { env } from "./config/env";
import Alert from "./models/Alert";
import Booking from "./models/Booking";
import Resource from "./models/Resource";
import User from "./models/User";

// Locations are NOT seeded here. They come from OpenStreetMap: run `npm run import:osm`.
// Resource "location" is free text. Edit it to match a place name once your map data is imported.

const resources = [
  { name: "Campus Shuttle 01", type: "Shuttle", location: "Main campus", capacity: 30, available: true },
  { name: "Campus Shuttle 02", type: "Shuttle", location: "Main campus", capacity: 30, available: true },
  { name: "Campus Shuttle 03", type: "Shuttle", location: "Main campus", capacity: 30, available: true },
  { name: "EV Charging Station 01", type: "EV Charging", location: "Parking zone", capacity: 4, available: true },
  { name: "Bike Station 01", type: "Bike Station", location: "Hostel area", capacity: 12, available: true },
];

const alerts = [
  {
    title: "Welcome to Conflux",
    message: "Shuttle, bike and EV availability is shown live on the Resources page.",
    severity: "info",
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // Wipes resources, bookings and alerts (users and locations are kept).
    await Booking.deleteMany({});
    await Alert.deleteMany({});
    await Resource.deleteMany({});

    await Resource.insertMany(resources);
    await Alert.insertMany(alerts);

    if (env.adminEmail && env.adminPassword) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 10);
      await User.findOneAndUpdate(
        { email: env.adminEmail.toLowerCase() },
        { name: "Conflux Admin", passwordHash, role: "admin" },
        { upsert: true }
      );
      console.log(`Admin account ready: ${env.adminEmail}`);
    } else {
      console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin account");
    }

    console.log(`Resources seeded: ${resources.length}`);
    console.log(`Alerts seeded: ${alerts.length}`);
    console.log("Next: run `npm run import:osm -- --replace` to load campus places from OpenStreetMap.");
    process.exit(0);
  } catch (error) {
    console.error("Database seeding failed ❌", error);
    process.exit(1);
  }
};

seedDatabase();
