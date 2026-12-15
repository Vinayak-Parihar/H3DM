import { User } from "../models/user.model.js";
import { Hotel } from "../models/hotel.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { USER_ROLES } from "../constants.js";

// GET /api/admin/owners
export const getOwners = asyncHandler(async (req, res) => {
  const owners = await User.find({ role: "owner" }).sort({ createdAt: -1 }).lean();

  const hotelCounts = await Hotel.aggregate([{ $group: { _id: "$owner", count: { $sum: 1 } } }]);
  const countByOwner = new Map(hotelCounts.map((h) => [String(h._id), h.count]));

  const data = owners.map(({ password, ...owner }) => ({
    ...owner,
    hotelCount: countByOwner.get(String(owner._id)) || 0,
  }));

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
