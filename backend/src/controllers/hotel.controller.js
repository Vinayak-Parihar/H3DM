import { Hotel } from "../models/hotel.model.js";
import { MenuItem } from "../models/menuItem.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { removePublicFile } from "../utils/fileUtils.js";

const pickHotelFields = ({ name, address, contactInfo, description }) => ({
  name,
  address,
  contactInfo,
  description,
});

// Owner's own hotel or 404 (never leak other owners' hotels)
export const findOwnedHotel = async (hotelId, ownerId) => {
  const hotel = await Hotel.findOne({ _id: hotelId, owner: ownerId });
  if (!hotel) throw new ApiError(404, "Hotel not found");
  return hotel;
};

// GET /api/hotels/mine
export const getMyHotels = asyncHandler(async (req, res) => {
  const hotels = await Hotel.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json(new ApiResponse(200, hotels, "Hotels fetched"));
});

// GET /api/hotels/:hotelId (public: name shown on customer menu)
export const getHotelPublic = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.hotelId).select("name address contactInfo description").lean();
  if (!hotel) throw new ApiError(404, "Hotel not found");
  return res.status(200).json(new ApiResponse(200, hotel, "Hotel fetched"));
});

// POST /api/hotels
export const createHotel = asyncHandler(async (req, res) => {
  const count = await Hotel.countDocuments({ owner: req.user._id });
  if (count >= req.user.maxHotels) {
    throw new ApiError(403, `Hotel limit reached (${req.user.maxHotels}). Contact admin.`);
  }

  const hotel = await Hotel.create({ ...pickHotelFields(req.body), owner: req.user._id });
  return res.status(201).json(new ApiResponse(201, hotel, "Hotel added successfully"));
});

// PATCH /api/hotels/:hotelId
export const updateHotel = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel(req.params.hotelId, req.user._id);
  hotel.set(pickHotelFields(req.body));
  await hotel.save();
  return res.status(200).json(new ApiResponse(200, hotel, "Hotel updated successfully"));
});

// DELETE /api/hotels/:hotelId (also removes its menu items and their files)
export const deleteHotel = asyncHandler(async (req, res) => {
  const hotel = await findOwnedHotel(req.params.hotelId, req.user._id);
  const items = await MenuItem.find({ hotel: hotel._id }).lean();

  await MenuItem.deleteMany({ hotel: hotel._id });
  await hotel.deleteOne();
  await Promise.all(items.flatMap((item) => [removePublicFile(item.image), removePublicFile(item.modelFile)]));

  return res.status(200).json(new ApiResponse(200, {}, "Hotel deleted successfully"));
});
