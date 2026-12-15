import { Router } from "express";
import { loginUser, logoutUser, getCurrentUser } from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/login").post(loginUser);
router.route("/logout").post(logoutUser);
router.route("/me").get(verifyJWT, getCurrentUser);

export default router;
