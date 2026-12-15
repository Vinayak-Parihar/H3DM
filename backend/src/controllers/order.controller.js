import mongoose from "mongoose";
import { Hotel } from "../models/hotel.model.js";
import { MenuItem } from "../models/menuItem.model.js";
import { Order } from "../models/order.model.js";
import { ORDER_STATUSES } from "../constants.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { findHotelBySlug, findOwnedHotel } from "./hotel.controller.js";

const ACTIVE_STATUSES = ["new", "preparing"];
const PUBLIC_ORDER_FIELDS = "number table items total note status createdAt";

// POST /api/orders/hotel/:hotelSlug (public, from a table QR)  body: { table, items: [{ itemId, qty }], note }
// ponytail: no rate limit / table PIN; anyone with the menu link can order. Add one if fake orders show up.
export const placeOrder = asyncHandler(async (req, res) => {
  const hotel = await findHotelBySlug(req.params.hotelSlug);
  if (!hotel.ordersEnabled) throw new ApiError(403, "This hotel is not taking orders from the menu");

  const table = Number(req.body.table);
  if (!Number.isInteger(table) || table < 1 || table > hotel.tableCount) throw new ApiError(400, "Invalid table number");

  const lines = req.body.items;
  if (!Array.isArray(lines) || lines.length === 0) throw new ApiError(400, "Add at least one item");
  if (lines.length > 50) throw new ApiError(400, "Too many items in one order");

  // Merge repeated items; prices always come from the database, never the client
  const qtyById = new Map();
  for (const { itemId, qty } of lines) {
    const n = Number(qty);
    if (!mongoose.isValidObjectId(itemId) || !Number.isInteger(n) || n < 1) throw new ApiError(400, "Invalid item in order");
    qtyById.set(String(itemId), (qtyById.get(String(itemId)) || 0) + n);
  }
  if ([...qtyById.values()].some((n) => n > 50)) throw new ApiError(400, "At most 50 of one item");

  const menuItems = await MenuItem.find({ _id: { $in: [...qtyById.keys()] }, hotel: hotel._id, isAvailable: true })
    .select("name price")
    .lean();
  if (menuItems.length !== qtyById.size) {
    throw new ApiError(400, "Some items are no longer available. Please refresh the menu.");
  }

  const items = menuItems.map((m) => ({ item: m._id, name: m.name, price: m.price, qty: qtyById.get(String(m._id)) }));
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const { orderSeq } = await Hotel.findByIdAndUpdate(hotel._id, { $inc: { orderSeq: 1 } }, { new: true }).select("orderSeq");

  const order = await Order.create({
    hotel: hotel._id,
    number: orderSeq,
    table,
    items,
    total,
    note: String(req.body.note || "").slice(0, 300),
  });
  const data = Object.fromEntries(PUBLIC_ORDER_FIELDS.split(" ").map((k) => [k, order[k]]));
  return res.status(201).json(new ApiResponse(201, { _id: order._id, ...data }, "Order placed"));
});

// GET /api/orders/track/:orderId (public: customer checks their order)
export const trackOrder = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.orderId)) throw new ApiError(404, "Order not found");
  const order = await Order.findById(req.params.orderId).select(PUBLIC_ORDER_FIELDS).lean();
  if (!order) throw new ApiError(404, "Order not found");
  return res.status(200).json(new ApiResponse(200, order, "Order fetched"));
});

// GET /api/orders/owner/:hotelSlug?view=active|today (owner)
export const getHotelOrders = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);
  const filter =
    req.query.view === "today"
      ? { hotel: hotel._id, createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
      : { hotel: hotel._id, status: { $in: ACTIVE_STATUSES } };
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  return res.status(200).json(new ApiResponse(200, orders, "Orders fetched"));
});

// PATCH /api/orders/:orderId/status  body: { status } (owner)
export const updateOrderStatus = asyncHandler(async (req, res) => {
  if (!ORDER_STATUSES.includes(req.body.status)) throw new ApiError(400, `Status must be one of: ${ORDER_STATUSES.join(", ")}`);
  if (!mongoose.isValidObjectId(req.params.orderId)) throw new ApiError(404, "Order not found");

  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(404, "Order not found");
  await findOwnedHotel({ _id: order.hotel }, req.user._id); // 404 for other owners

  order.status = req.body.status;
  await order.save();
  return res.status(200).json(new ApiResponse(200, order, "Order updated"));
});
