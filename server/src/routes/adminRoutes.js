import express from "express";
import AuditLog from "../models/AuditLog.js";
import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import Setting from "../models/Setting.js";
import Showtime from "../models/Showtime.js";
import User from "../models/User.js";
import { authorize, protect } from "../middleware/auth.js";

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/stats", async (req, res) => {
  const [users, movies, showtimes, bookings, revenue] = await Promise.all([
    User.countDocuments(),
    Movie.countDocuments({ status: { $ne: "archived" } }),
    Showtime.countDocuments({ status: "scheduled" }),
    Booking.countDocuments(),
    Booking.aggregate([{ $match: { paymentStatus: "paid" } }, { $group: { _id: null, total: { $sum: "$total" } } }])
  ]);
  res.json({ users, movies, showtimes, bookings, revenue: revenue[0]?.total || 0 });
});

router.get("/audit-logs", async (req, res) => {
  const logs = await AuditLog.find().populate("actor", "name email role").sort({ createdAt: -1 }).limit(100);
  res.json(logs);
});

router.get("/settings", async (req, res) => {
  res.json(await Setting.find().sort({ key: 1 }));
});

router.put("/settings/:key", async (req, res) => {
  const setting = await Setting.findOneAndUpdate({ key: req.params.key }, { value: req.body.value, description: req.body.description }, { upsert: true, new: true });
  res.json(setting);
});

export default router;
