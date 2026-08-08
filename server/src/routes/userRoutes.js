import express from "express";
import { body } from "express-validator";
import User from "../models/User.js";
import { authorize, protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { audit } from "../utils/audit.js";

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/", async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
});

router.post(
  "/",
  body("name").trim().isLength({ min: 2 }),
  body("email").isEmail().normalizeEmail(),
  body("password").isStrongPassword({ minLength: 8, minSymbols: 1 }),
  body("role").isIn(["customer", "receptionist", "admin"]),
  validate,
  async (req, res) => {
    const user = await User.create(req.body);
    await audit(req, "user.created", "User", user._id);
    res.status(201).json(user);
  }
);

router.put(
  "/:id",
  body("name").optional().trim().isLength({ min: 2 }),
  body("role").optional().isIn(["customer", "receptionist", "admin"]),
  body("status").optional().isIn(["active", "blocked"]),
  validate,
  async (req, res) => {
    const payload = { ...req.body };
    delete payload.password;
    const user = await User.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    await audit(req, "user.updated", "User", user._id);
    res.json(user);
  }
);

router.delete("/:id", async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { status: "blocked" }, { new: true });
  if (!user) return res.status(404).json({ message: "User not found" });
  await audit(req, "user.blocked", "User", user._id);
  res.json(user);
});

export default router;
