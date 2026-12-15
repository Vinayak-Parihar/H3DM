import { ApiError } from "../utils/ApiError.js";

// Use after verifyJWT
const requireRole = (role) => (req, _, next) => {
  if (req.user?.role === role) return next();
  next(new ApiError(403, `Access denied. ${role} role required.`));
};

export const verifyAdmin = requireRole("admin");
export const verifyOwner = requireRole("owner");
