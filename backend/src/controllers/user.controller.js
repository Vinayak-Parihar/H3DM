import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ACCESS_TOKEN_COOKIE } from "../constants.js";

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "strict",
};

// POST /api/users/login
export const loginUser = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  if (!username?.trim() || !password) {
    throw new ApiError(400, "Username and password are required");
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() });
  if (!user || !(await user.isPasswordCorrect(password))) {
    throw new ApiError(401, "Invalid username or password");
  }

  const accessToken = user.generateAccessToken();

  return res
    .status(200)
    .cookie(ACCESS_TOKEN_COOKIE, accessToken, cookieOptions)
    .json(new ApiResponse(200, { user }, "Logged in successfully"));
});

// POST /api/users/logout
export const logoutUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .clearCookie(ACCESS_TOKEN_COOKIE, cookieOptions)
    .json(new ApiResponse(200, {}, "Logged out successfully"));
});

// GET /api/users/me
export const getCurrentUser = asyncHandler(async (req, res) => {
  return res.status(200).json(new ApiResponse(200, { user: req.user }, "Current user"));
});
