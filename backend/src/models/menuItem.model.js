import mongoose, { Schema } from "mongoose";
import { ITEM_TAGS, ITEM_TYPES } from "../constants.js";

const translation = {
  name: { type: String, trim: true, maxlength: 255 },
  description: { type: String, trim: true },
};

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
    tag: {
      type: String,
      enum: ITEM_TAGS,
    },
    // Optional Marathi / Hindi text; the menu falls back to name/description
    translations: {
      mr: translation,
      hi: translation,
    },
    // Position inside its category on the menu (lower first)
    sortOrder: {
      type: Number,
      default: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const MenuItem = mongoose.model("MenuItem", menuItemSchema);
