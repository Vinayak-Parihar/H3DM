import mongoose, { Schema } from "mongoose";
import { ITEM_TYPES } from "../constants.js";

const menuItemSchema = new Schema(
  {
    hotel: {
      type: Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    image: {
      type: String, // public URL, e.g. /images/vadapav.png
      default: "",
    },
    modelFile: {
      type: String, // public URL, e.g. /models/biryani.glb
      default: "",
    },
    type: {
      type: String,
      enum: ITEM_TYPES,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const MenuItem = mongoose.model("MenuItem", menuItemSchema);
