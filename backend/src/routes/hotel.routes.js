import { Router } from "express";
import {
  getMyHotels,
  getHotelPublic,
  createHotel,
  updateHotel,
  deleteHotel,
} from "../controllers/hotel.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyOwner } from "../middlewares/role.middleware.js";

const router = Router();

router.route("/").post(verifyJWT, verifyOwner, createHotel);
router.route("/mine").get(verifyJWT, verifyOwner, getMyHotels);

router
  .route("/:hotelId")
  .get(getHotelPublic)
  .patch(verifyJWT, verifyOwner, updateHotel)
  .delete(verifyJWT, verifyOwner, deleteHotel);

export default router;
