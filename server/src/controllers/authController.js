import jwt from "jsonwebtoken";
import { body } from "express-validator";
import User from "../models/User.js";
import { signAccessToken, signRefreshToken } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

export const registerRules = [
  body("name").trim().isLength({ min: 2, max: 80 }),
  body("email").isEmail().normalizeEmail(),
  body("password").isStrongPassword({ minLength: 8, minSymbols: 1 }),
  validate
];

export const loginRules = [body("email").isEmail().normalizeEmail(), body("password").notEmpty(), validate];

function sanitizeUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone };
}

export async function register(req, res, next) {
  try {
    const exists = await User.exists({ email: req.body.email });
    if (exists) return res.status(409).json({ message: "Email is already registered" });
    const user = await User.create({ ...req.body, role: "customer" });
    res.status(201).json({ user: sanitizeUser(user), token: signAccessToken(user), refreshToken: signRefreshToken(user) });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const user = await User.findOne({ email: req.body.email }).select("+password");
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    if (user.lockedUntil && user.lockedUntil > new Date()) return res.status(423).json({ message: "Account temporarily locked" });
    const ok = await user.matchPassword(req.body.password);
    if (!ok) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();
      return res.status(401).json({ message: "Invalid credentials" });
    }
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    user.lastLoginAt = new Date();
    await user.save();
    res.json({ user: sanitizeUser(user), token: signAccessToken(user), refreshToken: signRefreshToken(user) });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ message: "Refresh token required" });
  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const user = await User.findById(decoded.id);
  if (!user || user.status !== "active") return res.status(401).json({ message: "Invalid account" });
  res.json({ token: signAccessToken(user), user: sanitizeUser(user) });
}

export async function me(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}
