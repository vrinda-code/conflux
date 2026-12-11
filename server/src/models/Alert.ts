import mongoose, { Document, Schema } from "mongoose";

export interface IAlert extends Document {
  title: string;
  message: string;
  severity: "info" | "warning" | "critical";
  active: boolean;
}

const alertSchema = new Schema<IAlert>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    severity: { type: String, enum: ["info", "warning", "critical"], default: "info" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IAlert>("Alert", alertSchema);
