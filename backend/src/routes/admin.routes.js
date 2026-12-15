import { Router } from "express";
import { getOwners, createUser } from "../controllers/admin.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyAdmin } from "../middlewares/role.middleware.js";

const router = Router();

router.use(verifyJWT, verifyAdmin);

router.route("/owners").get(getOwners);
router.route("/users").post(createUser);

export default router;
