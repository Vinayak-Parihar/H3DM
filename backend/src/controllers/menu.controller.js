import { MenuItem } from "../models/menuItem.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { removePublicFile, toPublicUrl } from "../utils/fileUtils.js";
import { findHotelBySlug, findOwnedHotel } from "./hotel.controller.js";

const PUBLIC_ITEM_FIELDS = "name category description price image modelFile type tag translations";

const uploadedUrls = (req) => ({
  image: toPublicUrl(req.files?.image?.[0]),
  modelFile: toPublicUrl(req.files?.modelFile?.[0]),
});

// Multipart sends everything as strings
const pickTranslations = (body) => {
  const keys = ["nameMr", "descriptionMr", "nameHi", "descriptionHi"];
  if (keys.every((k) => body[k] === undefined)) return undefined; // e.g. stock toggle: leave as is
  return {
    mr: { name: body.nameMr || "", description: body.descriptionMr || "" },
    hi: { name: body.nameHi || "", description: body.descriptionHi || "" },
  };
};

const pickItemFields = ({ name, category, description, price, type, tag, isAvailable, ...rest }) => ({
  name,
  category,
  description,
  price: price === undefined || price === "" ? undefined : Number(price),
  type: type === undefined ? undefined : type || null, // "" clears the type
  tag: tag === undefined ? undefined : tag || null,
  translations: pickTranslations(rest),
  isAvailable: isAvailable === undefined ? undefined : String(isAvailable) === "true",
});

const withoutUndefined = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

// Delete just-uploaded files when the request fails, so failed saves leave no orphans
const cleanupOnError = (handler) =>
  asyncHandler(async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      const { image, modelFile } = uploadedUrls(req);
      await Promise.all([removePublicFile(image), removePublicFile(modelFile)]);
      throw error;
    }
  });

const findOwnedItem = async (itemId, ownerId) => {
  const item = await MenuItem.findById(itemId);
  if (!item) throw new ApiError(404, "Menu item not found");
  const hotel = await findOwnedHotel({ _id: item.hotel }, ownerId);
  return { item, hotel };
};

const assertCategoryAllowed = (hotel, category) => {
  if (category !== undefined && !hotel.categories.includes(category)) {
    throw new ApiError(400, `Choose a category from the hotel's list (add "${category}" in My Hotels first)`);
  }
};

// GET /api/menu/hotel/:hotelSlug (public: customer menu, available items only)
export const getHotelMenu = asyncHandler(async (req, res) => {
  const hotel = await findHotelBySlug(req.params.hotelSlug);
  const items = await MenuItem.find({ hotel: hotel._id, isAvailable: true })
    .select(PUBLIC_ITEM_FIELDS)
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean();
  return res.status(200).json(new ApiResponse(200, items, "Menu fetched"));
});

// GET /api/menu/item/:itemId (public: AR view)
export const getMenuItem = asyncHandler(async (req, res) => {
  const item = await MenuItem.findById(req.params.itemId).select(PUBLIC_ITEM_FIELDS).lean();
  if (!item) throw new ApiError(404, "Menu item not found");
  return res.status(200).json(new ApiResponse(200, item, "Menu item fetched"));
});

// GET /api/menu/owner/:hotelSlug (owner: all items incl. unavailable)
export const getOwnerHotelItems = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);
  const items = await MenuItem.find({ hotel: hotel._id }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return res.status(200).json(new ApiResponse(200, items, "Menu items fetched"));
});

// POST /api/menu/owner/:hotelSlug
export const addMenuItem = cleanupOnError(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);

  const count = await MenuItem.countDocuments({ hotel: hotel._id });
  if (count >= req.user.maxMenuItemsPerHotel) {
    throw new ApiError(403, `Menu item limit reached (${req.user.maxMenuItemsPerHotel}). Contact admin.`);
  }
  assertCategoryAllowed(hotel, req.body.category ?? "");

  const item = await MenuItem.create(
    withoutUndefined({ ...pickItemFields(req.body), ...uploadedUrls(req), hotel: hotel._id, sortOrder: count })
  );
  return res.status(201).json(new ApiResponse(201, item, "Menu item added successfully"));
});

// PATCH /api/menu/item/:itemId
export const updateMenuItem = cleanupOnError(async (req, res) => {
  const { item, hotel } = await findOwnedItem(req.params.itemId, req.user._id);
  assertCategoryAllowed(hotel, req.body.category);
  const uploads = withoutUndefined(uploadedUrls(req));
  const replacedFiles = Object.keys(uploads).map((field) => item[field]);

  item.set(withoutUndefined({ ...pickItemFields(req.body), ...uploads }));
  await item.save();
  await Promise.all(replacedFiles.map(removePublicFile));

  return res.status(200).json(new ApiResponse(200, item, "Menu item updated successfully"));
});

// PUT /api/menu/owner/:hotelSlug/order  body: { itemIds: [...] } (every item of the hotel, in menu order)
export const reorderMenuItems = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel({ slug: req.params.hotelSlug }, req.user._id);
  const { itemIds } = req.body;
  if (!Array.isArray(itemIds)) throw new ApiError(400, "itemIds must be a list");

  const existing = await MenuItem.find({ hotel: hotel._id }).select("_id").lean();
  const ids = new Set(existing.map((i) => String(i._id)));
  if (itemIds.length !== ids.size || new Set(itemIds).size !== ids.size || !itemIds.every((id) => ids.has(String(id)))) {
    throw new ApiError(400, "Send every item of this hotel exactly once");
  }

  await MenuItem.bulkWrite(
    itemIds.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { $set: { sortOrder: index } } } }))
  );
  return res.status(200).json(new ApiResponse(200, {}, "Order saved"));
});

// DELETE /api/menu/item/:itemId
export const deleteMenuItem = asyncHandler(async (req, res) => {
  const { item } = await findOwnedItem(req.params.itemId, req.user._id);
  await item.deleteOne();
  await Promise.all([removePublicFile(item.image), removePublicFile(item.modelFile)]);
  return res.status(200).json(new ApiResponse(200, {}, "Menu item deleted successfully"));
});
