import mongoose, { Schema, Document } from "mongoose";

export interface ILocation extends Document {
  name: string;
  type: string;
  category: string;
  description?: string;
  aliases?: string[];
  latitude: number;
  longitude: number;
  available: boolean;
  osmId?: string;
}

const locationSchema = new Schema<ILocation>(
  {
    name: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      required: true,
    },

    description: {
      type: String,
    },

    aliases: {
      type: [String],
      default: [],
    },

    latitude: {
      type: Number,
      required: true,
    },

    longitude: {
      type: Number,
      required: true,
    },

    available: {
      type: Boolean,
      default: true,
    },

    // e.g. "way/123456". Set by the OpenStreetMap import so re-imports update instead of duplicate.
    osmId: {
      type: String,
      index: { unique: true, sparse: true },
    },
  },
  {
    timestamps: true,
  }
);

const Location = mongoose.model<ILocation>(
  "Location",
  locationSchema
);

export default Location;