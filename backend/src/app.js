import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";

import userRouter from "./routes/user.routes.js";
import adminRouter from "./routes/admin.routes.js";
import hotelRouter from "./routes/hotel.routes.js";
import menuRouter from "./routes/menu.routes.js";
import orderRouter from "./routes/order.routes.js";

import { ApiError } from "./utils/ApiError.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "https://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());
app.use(express.static("public")); // /images/*, /models/*

// Request logger middleware
app.use((req, res, next) => {
  if (process.env.NODE_ENV !== "test") {
    res.on("finish", () => {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode}`);
    });
  }
  next();
});

// Route declarations
app.use("/api/users", userRouter);
app.use("/api/admin", adminRouter);
app.use("/api/hotels", hotelRouter);
app.use("/api/menu", menuRouter);
app.use("/api/orders", orderRouter);

// Serve the built frontend (single-host deploy); non-API GETs fall back to the SPA
const frontendDist = fileURLToPath(new URL("../../frontend/dist", import.meta.url));
app.use(express.static(frontendDist));
app.get(/^(?!\/api\/).*/, (req, res, next) => {
  res.sendFile(path.join(frontendDist, "index.html"), (err) => err && next());
});

// Catch-all 404 for unhandled API routes
app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

// Centralized error handling middleware
app.use(errorHandler);

export default app;
