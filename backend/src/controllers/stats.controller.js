import { DailyStat } from "../models/dailyStat.model.js";
import { MenuItem } from "../models/menuItem.model.js";
import { Order } from "../models/order.model.js";
import { ORDER_STATUSES } from "../constants.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { findHotelBySlug, findOwnedHotel } from "./hotel.controller.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const indiaDate = (date = new Date()) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// ponytail: public counters, anyone can inflate them; add rate limiting if numbers start to matter
const bump = (hotelId, inc) =>
  DailyStat.updateOne({ hotel: hotelId, date: indiaDate() }, { $inc: inc }, { upsert: true });

// POST /api/hotels/:hotelSlug/view (public: customer opened the menu)
export const trackMenuView = asyncHandler(async (req, res) => {
  const hotel = await findHotelBySlug(req.params.hotelSlug);
  await bump(hotel._id, { menuViews: 1 });
  return res.status(204).end();
});

// POST /api/menu/item/:itemId/view (public: customer opened 3D/AR)
export const trackModelView = asyncHandler(async (req, res) => {
  const item = await MenuItem.findById(req.params.itemId).select("hotel").lean();
  if (!item) throw new ApiError(404, "Menu item not found");
  await bump(item.hotel, { [`modelViews.${item._id}`]: 1 });
  return res.status(204).end();
});

// GET /api/hotels/:hotelSlug/stats?days=30 (owner)
export const getHotelStats = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);
  const days = Math.min(Math.max(Number.parseInt(req.query.days, 10) || 30, 1), 90);

  // Oldest first, every day present (zero when nothing happened)
  const now = Date.now();
  const dates = Array.from({ length: days }, (_, i) => indiaDate(new Date(now - (days - 1 - i) * DAY_MS)));
  const stats = await DailyStat.find({ hotel: hotel._id, date: { $gte: dates[0] } }).lean();
  const byDate = new Map(stats.map((s) => [s.date, s]));

  // Orders in the same period (India days), split by status
  const since = new Date(`${dates[0]}T00:00:00+05:30`);
  const [orderAgg] = await Order.aggregate([
    { $match: { hotel: hotel._id, createdAt: { $gte: since } } },
    {
      $facet: {
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$total" } } }],
        byDay: [
          { $group: { _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: "Asia/Kolkata" } }, count: { $sum: 1 } } },
        ],
        topItems: [
          { $match: { status: { $ne: "cancelled" } } },
          { $unwind: "$items" },
          { $group: { _id: "$items.name", qty: { $sum: "$items.qty" } } },
          { $sort: { qty: -1, _id: 1 } },
          { $limit: 10 },
        ],
      },
    },
  ]);
  const ordersByDay = new Map(orderAgg.byDay.map((d) => [d._id, d.count]));
  const statusMap = new Map(orderAgg.byStatus.map((s) => [s._id, s]));
  const orders = {
    byStatus: Object.fromEntries(ORDER_STATUSES.map((s) => [s, statusMap.get(s)?.count || 0])),
    revenue: statusMap.get("served")?.total || 0, // only served orders count as earned
    topItems: orderAgg.topItems.map((i) => ({ name: i._id, qty: i.qty })),
  };

  const modelTotals = new Map();
  const daily = dates.map((date) => {
    const s = byDate.get(date);
    let modelViews = 0;
    for (const [itemId, count] of Object.entries(s?.modelViews || {})) {
      modelViews += count;
      modelTotals.set(itemId, (modelTotals.get(itemId) || 0) + count);
    }
    return { date, menuViews: s?.menuViews || 0, modelViews, orders: ordersByDay.get(date) || 0 };
  });

  const items = await MenuItem.find({ hotel: hotel._id, _id: { $in: [...modelTotals.keys()] } })
    .select("name")
    .lean();
  const topItems = items
    .map((item) => ({ _id: item._id, name: item.name, views: modelTotals.get(String(item._id)) }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  return res.status(200).json(new ApiResponse(200, { hotel: { name: hotel.name, slug: hotel.slug }, daily, topItems, orders }, "Stats fetched"));
});
