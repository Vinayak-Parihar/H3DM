import { Router } from "express";
import { getOwners, createUser, resetOwnerPassword, deleteOwner, updateOwnerLimits } from "../controllers/admin.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyAdmin } from "../middlewares/role.middleware.js";

const router = Router();

router.use(verifyJWT, verifyAdmin);

router.route("/owners").get(getOwners);
router.route("/owners/:userId").delete(deleteOwner);
router.route("/owners/:userId/password").patch(resetOwnerPassword);
router.route("/owners/:userId/limits").patch(updateOwnerLimits);
router.route("/users").post(createUser);

export default router;
