import mongoose, { Document, Schema } from "mongoose";

export interface IResource extends Document {
  name: string;
  type: string;
  location: string;
  capacity: number;
  available: boolean;
}

const resourceSchema = new Schema<IResource>(
  {
    name: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      required: true,
    },

    location: {
      type: String,
      required: true,
    },

    capacity: {
      type: Number,
      required: true,
    },

    available: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Resource = mongoose.model<IResource>(
  "Resource",
  resourceSchema
);

export default Resource;