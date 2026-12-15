import { MenuItem } from "../models/menuItem.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { removePublicFile, toPublicUrl } from "../utils/fileUtils.js";
import { findOwnedHotel } from "./hotel.controller.js";

const PUBLIC_ITEM_FIELDS = "name category description price image modelFile type";

const uploadedUrls = (req) => ({
  image: toPublicUrl(req.files?.image?.[0]),
  modelFile: toPublicUrl(req.files?.modelFile?.[0]),
});

// Multipart sends everything as strings
const pickItemFields = ({ name, category, description, price, type, isAvailable }) => ({
  name,
  category,
  description,
  price: price === undefined || price === "" ? undefined : Number(price),
  type: type === undefined ? undefined : type || null, // "" clears the type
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
  await findOwnedHotel(item.hotel, ownerId);
  return item;
};

// GET /api/menu/hotel/:hotelId (public: customer menu, available items only)
export const getHotelMenu = asyncHandler(async (req, res) => {
  const items = await MenuItem.find({ hotel: req.params.hotelId, isAvailable: true })
    .select(PUBLIC_ITEM_FIELDS)
    .sort({ category: 1, name: 1 })
    .lean();
  return res.status(200).json(new ApiResponse(200, items, "Menu fetched"));
});

// GET /api/menu/item/:itemId (public: AR view)
export const getMenuItem = asyncHandler(async (req, res) => {
  const item = await MenuItem.findById(req.params.itemId).select(PUBLIC_ITEM_FIELDS).lean();
  if (!item) throw new ApiError(404, "Menu item not found");
  return res.status(200).json(new ApiResponse(200, item, "Menu item fetched"));
});

// GET /api/menu/owner/:hotelId (owner: all items incl. unavailable)
export const getOwnerHotelItems = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel(req.params.hotelId, req.user._id);
  const items = await MenuItem.find({ hotel: hotel._id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json(new ApiResponse(200, items, "Menu items fetched"));
});

// POST /api/menu/owner/:hotelId
export const addMenuItem = cleanupOnError(async (req, res) => {
  const hotel = await findOwnedHotel(req.params.hotelId, req.user._id);

  const count = await MenuItem.countDocuments({ hotel: hotel._id });
  if (count >= req.user.maxMenuItemsPerHotel) {
    throw new ApiError(403, `Menu item limit reached (${req.user.maxMenuItemsPerHotel}). Contact admin.`);
  }

  const item = await MenuItem.create(
    withoutUndefined({ ...pickItemFields(req.body), ...uploadedUrls(req), hotel: hotel._id })
  );
  return res.status(201).json(new ApiResponse(201, item, "Menu item added successfully"));
});

// PATCH /api/menu/item/:itemId
export const updateMenuItem = cleanupOnError(async (req, res) => {
  const item = await findOwnedItem(req.params.itemId, req.user._id);
  const uploads = withoutUndefined(uploadedUrls(req));
  const replacedFiles = Object.keys(uploads).map((field) => item[field]);

  item.set(withoutUndefined({ ...pickItemFields(req.body), ...uploads }));
  await item.save();
  await Promise.all(replacedFiles.map(removePublicFile));

  return res.status(200).json(new ApiResponse(200, item, "Menu item updated successfully"));
});

// DELETE /api/menu/item/:itemId
export const deleteMenuItem = asyncHandler(async (req, res) => {
  const item = await findOwnedItem(req.params.itemId, req.user._id);
  await item.deleteOne();
  await Promise.all([removePublicFile(item.image), removePublicFile(item.modelFile)]);
  return res.status(200).json(new ApiResponse(200, {}, "Menu item deleted successfully"));
});
