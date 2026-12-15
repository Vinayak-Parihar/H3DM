import { Hotel } from "../models/hotel.model.js";
import { MenuItem } from "../models/menuItem.model.js";
import { DailyStat } from "../models/dailyStat.model.js";
import { Order } from "../models/order.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { removePublicFile, toPublicUrl } from "../utils/fileUtils.js";

const toBool = (value) => (value === undefined ? undefined : String(value) === "true"); // multipart sends strings

const pickHotelFields = ({
  name,
  address,
  contactInfo,
  description,
  themeColor,
  showVegFilter,
  showNonVegFilter,
  ordersEnabled,
  tableCount,
}) => ({
  name,
  address,
  contactInfo,
  description,
  themeColor: themeColor === undefined ? undefined : themeColor || null, // "" resets to the default
  showVegFilter: toBool(showVegFilter),
  showNonVegFilter: toBool(showNonVegFilter),
  ordersEnabled: toBool(ordersEnabled),
  tableCount: tableCount === undefined || tableCount === "" ? undefined : Number(tableCount),
});

// Remove the just-uploaded logo when the request fails
const cleanupLogoOnError = (handler) =>
  asyncHandler(async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      await removePublicFile(toPublicUrl(req.file));
      throw error;
    }
  });

// Hotel by slug or 404
export const findHotelBySlug = async (slug) => {
  const hotel = await Hotel.findOne({ slug: String(slug).toLowerCase() });
  if (!hotel) throw new ApiError(404, "Hotel not found");
  return hotel;
};

// Owner's own hotel or 404 (never leak other owners' hotels). filter: { slug } or { _id }
export const findOwnedHotel = async (filter, ownerId) => {
  const hotel = await Hotel.findOne({ ...filter, owner: ownerId });
  if (!hotel) throw new ApiError(404, "Hotel not found");
  return hotel;
};

// GET /api/hotels/mine
export const getMyHotels = asyncHandler(async (req, res) => {
  const hotels = await Hotel.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json(new ApiResponse(200, hotels, "Hotels fetched"));
});

// GET /api/hotels/:hotelSlug (public: name shown on customer menu)
export const getHotelPublic = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findOne({ slug: req.params.hotelSlug.toLowerCase() })
    .select("name slug address contactInfo description categories logo themeColor showVegFilter showNonVegFilter ordersEnabled tableCount")
    .lean();
  if (!hotel) throw new ApiError(404, "Hotel not found");
  return res.status(200).json(new ApiResponse(200, hotel, "Hotel fetched"));
});

// POST /api/hotels
export const createHotel = cleanupLogoOnError(async (req, res) => {
  const count = await Hotel.countDocuments({ owner: req.user._id });
  if (count >= req.user.maxHotels) {
    throw new ApiError(403, `Hotel limit reached (${req.user.maxHotels}). Contact admin.`);
  }

  const hotel = await Hotel.create({ ...pickHotelFields(req.body), logo: toPublicUrl(req.file), owner: req.user._id });
  return res.status(201).json(new ApiResponse(201, hotel, "Hotel added successfully"));
});

// PATCH /api/hotels/:hotelSlug (slug stays the same on rename). Multipart: optional "logo" file, removeLogo=true
export const updateHotel = cleanupLogoOnError(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);
  const oldLogo = hotel.logo;
  const newLogo = req.file ? toPublicUrl(req.file) : String(req.body.removeLogo) === "true" ? null : undefined;

  hotel.set(Object.fromEntries(Object.entries(pickHotelFields(req.body)).filter(([, v]) => v !== undefined)));
  if (newLogo !== undefined) hotel.logo = newLogo;
  await hotel.save();
  if (newLogo !== undefined) await removePublicFile(oldLogo);
  return res.status(200).json(new ApiResponse(200, hotel, "Hotel updated successfully"));
});

// PUT /api/hotels/:hotelSlug/categories  body: { categories: ["Breakfast", ...] } (full list, in order)
export const updateHotelCategories = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);

  if (!Array.isArray(req.body.categories)) throw new ApiError(400, "categories must be a list");

  // trim, drop empties, de-duplicate case-insensitively (first spelling wins)
  const seen = new Set();
  const categories = req.body.categories
    .map((c) => String(c).trim())
    .filter((c) => c && !seen.has(c.toLowerCase()) && seen.add(c.toLowerCase()));

  if (categories.length > 50) throw new ApiError(400, "At most 50 categories");
  if (categories.some((c) => c.length > 50)) throw new ApiError(400, "Category names can be at most 50 characters");

  // Don't orphan items: a category still used by items can't be removed
  const removed = hotel.categories.filter((c) => !categories.includes(c));
  if (removed.length) {
    const inUse = await MenuItem.aggregate([
      { $match: { hotel: hotel._id, category: { $in: removed } } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]);
    if (inUse.length) {
      const detail = inUse.map((c) => `"${c._id}" (${c.count} item${c.count > 1 ? "s" : ""})`).join(", ");
      throw new ApiError(400, `Move or delete the items first. Still in use: ${detail}`);
    }
  }

  hotel.categories = categories;
  await hotel.save();
  return res.status(200).json(new ApiResponse(200, hotel, "Categories saved"));
});

// Deletes matching hotels with their menu items and uploaded files. Returns number of hotels removed.
export const removeHotels = async (filter) => {
  const hotels = await Hotel.find(filter).select("_id logo").lean();
  const hotelIds = hotels.map((h) => h._id);
  const items = await MenuItem.find({ hotel: { $in: hotelIds } }).lean();

  await MenuItem.deleteMany({ hotel: { $in: hotelIds } });
  await Hotel.deleteMany({ _id: { $in: hotelIds } });
  await DailyStat.deleteMany({ hotel: { $in: hotelIds } });
  await Order.deleteMany({ hotel: { $in: hotelIds } });
  await Promise.all([
    ...items.flatMap((item) => [removePublicFile(item.image), removePublicFile(item.modelFile)]),
    ...hotels.map((h) => removePublicFile(h.logo)),
  ]);

  return hotelIds.length;
};

// DELETE /api/hotels/:hotelSlug (also removes its menu items and their files)
export const deleteHotel = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);
  await removeHotels({ _id: hotel._id });
  return res.status(200).json(new ApiResponse(200, {}, "Hotel deleted successfully"));
});
