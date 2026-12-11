import mongoose, { Document, Schema, Types } from "mongoose";

export interface IBooking extends Document {
  user: Types.ObjectId;
  resource: Types.ObjectId;
  seats: number;
  status: "active" | "cancelled";
}

const bookingSchema = new Schema<IBooking>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    resource: { type: Schema.Types.ObjectId, ref: "Resource", required: true, index: true },
    seats: { type: Number, default: 1, min: 1, max: 10 },
    status: { type: String, enum: ["active", "cancelled"], default: "active" },
  },
  { timestamps: true }
);

export default mongoose.model<IBooking>("Booking", bookingSchema);
