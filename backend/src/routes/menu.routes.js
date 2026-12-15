import { Router } from "express";
import {
  getHotelMenu,
  getMenuItem,
  getOwnerHotelItems,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  reorderMenuItems,
} from "../controllers/menu.controller.js";
import { trackModelView } from "../controllers/stats.controller.js";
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

router.route("/item/:itemId/view").post(trackModelView);

// Owner
router
  .route("/owner/:hotelSlug")
  .get(verifyJWT, verifyOwner, getOwnerHotelItems)
  .post(verifyJWT, verifyOwner, menuItemUpload, addMenuItem);

router.route("/owner/:hotelSlug/order").put(verifyJWT, verifyOwner, reorderMenuItems);

export default router;
