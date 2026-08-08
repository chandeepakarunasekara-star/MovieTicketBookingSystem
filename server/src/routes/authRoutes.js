import express from "express";
import { authLimiter } from "../middleware/security.js";
import { protect } from "../middleware/auth.js";
import { login, loginRules, me, refresh, register, registerRules } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", authLimiter, registerRules, register);
router.post("/login", authLimiter, loginRules, login);
router.post("/refresh", refresh);
router.get("/me", protect, me);

export default router;
