import { Router } from "express";
import { placeOrder, trackOrder, getHotelOrders, updateOrderStatus } from "../controllers/order.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyOwner } from "../middlewares/role.middleware.js";

const router = Router();

// Public (customer at a table)
router.route("/hotel/:hotelSlug").post(placeOrder);
router.route("/track/:orderId").get(trackOrder);

// Owner
router.route("/owner/:hotelSlug").get(verifyJWT, verifyOwner, getHotelOrders);
router.route("/:orderId/status").patch(verifyJWT, verifyOwner, updateOrderStatus);

export default router;
