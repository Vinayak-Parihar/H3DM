import mongoose, { Schema } from "mongoose";

// One document per hotel per day (India time). Counters only, no visitor data.
const dailyStatSchema = new Schema({
  hotel: { type: Schema.Types.ObjectId, ref: "Hotel", required: true },
  date: { type: String, required: true }, // "2026-12-15"
  menuViews: { type: Number, default: 0 },
  modelViews: { type: Map, of: Number, default: {} }, // itemId -> 3D/AR opens
});
dailyStatSchema.index({ hotel: 1, date: 1 }, { unique: true });

export const DailyStat = mongoose.model("DailyStat", dailyStatSchema);
