import { Router } from "express";
import {
  getMyHotels,
  getHotelPublic,
  createHotel,
  updateHotel,
  deleteHotel,
  updateHotelCategories,
} from "../controllers/hotel.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyOwner } from "../middlewares/role.middleware.js";
import { hotelLogoUpload } from "../middlewares/multer.middleware.js";
import { getHotelStats, trackMenuView } from "../controllers/stats.controller.js";

const router = Router();

router.route("/").post(verifyJWT, verifyOwner, hotelLogoUpload, createHotel);
router.route("/mine").get(verifyJWT, verifyOwner, getMyHotels);

router
  .route("/:hotelSlug")
  .get(getHotelPublic)
  .patch(verifyJWT, verifyOwner, hotelLogoUpload, updateHotel)
  .delete(verifyJWT, verifyOwner, deleteHotel);

router.route("/:hotelSlug/view").post(trackMenuView);
router.route("/:hotelSlug/stats").get(verifyJWT, verifyOwner, getHotelStats);
router.route("/:hotelSlug/categories").put(verifyJWT, verifyOwner, updateHotelCategories);

export default router;
