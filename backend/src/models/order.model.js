import mongoose, { Schema } from "mongoose";
import { ORDER_STATUSES } from "../constants.js";

// Name and price are copied at order time, so later menu edits don't change old orders
const orderItemSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: "MenuItem", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1, max: 50 },
  },
  { _id: false }
);

const orderSchema = new Schema(
  {
    hotel: { type: Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    number: { type: Number, required: true }, // per-hotel running number shown to staff and customer
    table: { type: Number, required: true, min: 1 },
    items: { type: [orderItemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ORDER_STATUSES, default: "new" },
  },
  { timestamps: true }
);

export const Order = mongoose.model("Order", orderSchema);
