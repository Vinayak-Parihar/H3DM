import { Router } from "express";
import {
  getHotelMenu,
  getMenuItem,
  getOwnerHotelItems,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from "../controllers/menu.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyOwner } from "../middlewares/role.middleware.js";
import { menuItemUpload } from "../middlewares/multer.middleware.js";

const router = Router();

// Public (customer menu + AR view)
router.route("/hotel/:hotelSlug").get(getHotelMenu);

router
  .route("/item/:itemId")
  .get(getMenuItem)
  .patch(verifyJWT, verifyOwner, menuItemUpload, updateMenuItem)
  .delete(verifyJWT, verifyOwner, deleteMenuItem);

// Owner
router
  .route("/owner/:hotelSlug")
  .get(verifyJWT, verifyOwner, getOwnerHotelItems)
  .post(verifyJWT, verifyOwner, menuItemUpload, addMenuItem);

export default router;
