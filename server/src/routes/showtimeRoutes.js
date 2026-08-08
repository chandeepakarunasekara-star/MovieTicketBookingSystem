import express from "express";
import { body } from "express-validator";
import Showtime from "../models/Showtime.js";
import { authorize, protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { audit } from "../utils/audit.js";
import { createSeatMap } from "../utils/seats.js";

const router = express.Router();
const canManage = [protect, authorize("admin", "receptionist")];

const rules = [
  body("movie").isMongoId(),
  body("screen").trim().isLength({ min: 1 }),
  body("startsAt").isISO8601(),
  body("endsAt").isISO8601(),
  body("basePrice").isFloat({ min: 0 }),
  validate
];

router.get("/", async (req, res) => {
  const query = {};
  if (req.query.movie) query.movie = req.query.movie;
  if (req.query.status) query.status = req.query.status;
  const showtimes = await Showtime.find(query).populate("movie").sort({ startsAt: 1 });
  res.json(showtimes);
});

router.get("/:id", async (req, res) => {
  const showtime = await Showtime.findById(req.params.id).populate("movie");
  if (!showtime) return res.status(404).json({ message: "Showtime not found" });
  res.json(showtime);
});

router.post("/", canManage, rules, async (req, res) => {
  const showtime = await Showtime.create({ ...req.body, seats: req.body.seats?.length ? req.body.seats : createSeatMap() });
  await audit(req, "showtime.created", "Showtime", showtime._id);
  res.status(201).json(showtime);
});

router.put("/:id", canManage, rules, async (req, res) => {
  const showtime = await Showtime.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!showtime) return res.status(404).json({ message: "Showtime not found" });
  await audit(req, "showtime.updated", "Showtime", showtime._id);
  res.json(showtime);
});

router.patch("/:id/status", canManage, body("status").isIn(["scheduled", "cancelled", "completed"]), validate, async (req, res) => {
  const showtime = await Showtime.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!showtime) return res.status(404).json({ message: "Showtime not found" });
  await audit(req, "showtime.status", "Showtime", showtime._id, { status: req.body.status });
  res.json(showtime);
});

router.delete("/:id", canManage, async (req, res) => {
  const showtime = await Showtime.findByIdAndUpdate(req.params.id, { status: "cancelled" }, { new: true });
  if (!showtime) return res.status(404).json({ message: "Showtime not found" });
  await audit(req, "showtime.cancelled", "Showtime", showtime._id);
  res.json(showtime);
});

export default router;
