import mongoose from "mongoose";
import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const toApiError = (err) => {
  if (err instanceof ApiError) return err;

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large (max 50 MB)."
        : `Invalid file for "${err.field}". Images: png/jpg/webp, 3D model: .glb`;
    return new ApiError(400, message);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return new ApiError(400, "Validation failed", Object.values(err.errors).map((e) => e.message));
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(400, `Invalid ${err.path}`);
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    return new ApiError(409, `${field} already exists`);
  }

  return new ApiError(err.statusCode || 500, err.message || "Internal Server Error", [], err.stack);
};

const errorHandler = (err, req, res, next) => {
  const error = toApiError(err);

  if (error.statusCode >= 500) console.error(err);
  else if (process.env.NODE_ENV !== "test") console.warn(`  -> ${error.statusCode} ${error.message}`);

  return res.status(error.statusCode).json({
    statusCode: error.statusCode,
    success: false,
    message: error.message,
    errors: error.errors || [],
    ...(process.env.NODE_ENV === "development" ? { stack: error.stack } : {}),
  });
};

export { errorHandler };
