import { User } from "../models/user.model.js";
import { Hotel } from "../models/hotel.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { USER_ROLES } from "../constants.js";
import { removeHotels } from "./hotel.controller.js";

// GET /api/admin/owners
export const getOwners = asyncHandler(async (req, res) => {
  const owners = await User.find({ role: "owner" }).sort({ createdAt: -1 }).lean();

  const hotels = await Hotel.find().select("owner name slug").sort({ name: 1 }).lean();
  const hotelsByOwner = Map.groupBy(hotels, (h) => String(h.owner));

  const data = owners.map(({ password, ...owner }) => {
    const ownerHotels = hotelsByOwner.get(String(owner._id)) || [];
    return {
      ...owner,
      hotelCount: ownerHotels.length,
      hotels: ownerHotels.map(({ _id, name, slug }) => ({ _id, name, slug })),
    };
  });

  return res.status(200).json(new ApiResponse(200, data, "Owners fetched"));
});

// POST /api/admin/users
export const createUser = asyncHandler(async (req, res) => {
  const { username, email, phoneNumber, password, role, maxHotels, maxMenuItemsPerHotel } = req.body;

  if (!username?.trim() || !email?.trim() || !password) {
    throw new ApiError(400, "Username, email and password are required");
  }
  if (!/^[a-z0-9_ ]{3,}$/i.test(username.trim())) {
    throw new ApiError(400, "Username must be at least 3 letters, numbers or spaces");
  }
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    throw new ApiError(400, "Invalid email");
  }
  if (phoneNumber && !/^\d{10,15}$/.test(phoneNumber)) {
    throw new ApiError(400, "Phone number must be 10-15 digits");
  }
  if (password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters");
  }
  if (role && !USER_ROLES.includes(role)) {
    throw new ApiError(400, `Role must be one of: ${USER_ROLES.join(", ")}`);
  }

  const user = await User.create({
    username,
    email,
    phoneNumber,
    password,
    role,
    maxHotels,
    maxMenuItemsPerHotel,
  });

  return res.status(201).json(new ApiResponse(201, user, "User created successfully"));
});

// PATCH /api/admin/owners/:userId/limits
export const updateOwnerLimits = asyncHandler(async (req, res) => {
  const limits = {};
  for (const field of ["maxHotels", "maxMenuItemsPerHotel"]) {
    if (req.body[field] === undefined) continue;
    const value = Number(req.body[field]);
    if (!Number.isInteger(value) || value < 0 || value > 10000) {
      throw new ApiError(400, `${field} must be a whole number from 0 to 10000`);
    }
    limits[field] = value;
  }
  if (Object.keys(limits).length === 0) throw new ApiError(400, "Nothing to update");

  const owner = await User.findOneAndUpdate({ _id: req.params.userId, role: "owner" }, limits, {
    new: true,
  }).select("-password");
  if (!owner) throw new ApiError(404, "Owner not found");

  return res.status(200).json(new ApiResponse(200, owner, `Limits updated for ${owner.username}`));
});

// DELETE /api/admin/owners/:userId (also deletes the owner's hotels, menu items and uploaded files)
export const deleteOwner = asyncHandler(async (req, res) => {
  const owner = await User.findOne({ _id: req.params.userId, role: "owner" });
  if (!owner) throw new ApiError(404, "Owner not found");

  const hotelCount = await removeHotels({ owner: owner._id });
  await owner.deleteOne();

  return res
    .status(200)
    .json(new ApiResponse(200, { hotelCount }, `Deleted ${owner.username} and ${hotelCount} hotel(s)`));
});

// PATCH /api/admin/owners/:userId/password (admins reset their own password via `npm run seed:admin`)
export const resetOwnerPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters");
  }

  const owner = await User.findOne({ _id: req.params.userId, role: "owner" });
  if (!owner) throw new ApiError(404, "Owner not found");

  owner.password = password; // hashed by the pre("save") hook
  await owner.save();

  return res.status(200).json(new ApiResponse(200, {}, `Password reset for ${owner.username}`));
});
