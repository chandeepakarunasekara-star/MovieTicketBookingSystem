import express from "express";
import { body } from "express-validator";
import { nanoid } from "nanoid";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Showtime from "../models/Showtime.js";
import User from "../models/User.js";
import { authorize, protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { audit } from "../utils/audit.js";

const router = express.Router();

const createRules = [
  body("showtime").isMongoId(),
  body("seats").isArray({ min: 1 }),
  body("paymentMethod").optional().isIn(["cash", "card", "online"]),
  validate
];

async function reserveSeats(showtimeId, seats) {
  const showtime = await Showtime.findById(showtimeId);
  if (!showtime || showtime.status !== "scheduled") throw new Error("Showtime unavailable");
  const unavailable = seats.filter((seatNo) => showtime.seats.find((s) => s.seatNo === seatNo)?.status !== "available");
  if (unavailable.length) throw new Error(`Seats unavailable: ${unavailable.join(", ")}`);
  showtime.seats = showtime.seats.map((seat) => (seats.includes(seat.seatNo) ? { ...seat.toObject(), status: "sold" } : seat));
  await showtime.save();
  return showtime;
}

router.get("/", protect, async (req, res) => {
  const query = ["admin", "receptionist"].includes(req.user.role) ? {} : { customer: req.user._id };
  const bookings = await Booking.find(query).populate("customer", "name email phone").populate({ path: "showtime", populate: "movie" }).sort({ createdAt: -1 });
  res.json(bookings);
});

router.get("/:id", protect, async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("customer", "name email phone").populate({ path: "showtime", populate: "movie" });
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  if (req.user.role === "customer" && !booking.customer._id.equals(req.user._id)) return res.status(403).json({ message: "Forbidden" });
  res.json(booking);
});

router.post("/", protect, createRules, async (req, res, next) => {
  try {
    const customer = req.body.customer && req.user.role !== "customer" ? await User.findById(req.body.customer) : req.user;
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    const showtime = await reserveSeats(req.body.showtime, req.body.seats);
    const subtotal = req.body.seats.length * showtime.basePrice;
    const discount = Number(req.body.discount || 0);
    const total = Math.max(subtotal - discount, 0);
    const booking = await Booking.create({
      bookingCode: nanoid(10).toUpperCase(),
      customer: customer._id,
      handledBy: req.user.role === "customer" ? undefined : req.user._id,
      showtime: showtime._id,
      seats: req.body.seats,
      channel: req.user.role === "customer" ? "online" : "counter",
      subtotal,
      discount,
      total,
      paymentStatus: req.body.paymentMethod ? "paid" : "pending",
      status: req.body.paymentMethod ? "confirmed" : "reserved",
      notes: req.body.notes
    });
    if (req.body.paymentMethod) {
      await Payment.create({ booking: booking._id, method: req.body.paymentMethod, amount: total, status: "paid", reference: req.body.reference });
    }
    await audit(req, "booking.created", "Booking", booking._id, { seats: req.body.seats });
    res.status(201).json(await booking.populate({ path: "showtime", populate: "movie" }));
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/check-in", protect, authorize("admin", "receptionist"), async (req, res) => {
  const booking = await Booking.findByIdAndUpdate(req.params.id, { status: "checked_in", checkedInAt: new Date() }, { new: true });
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  await audit(req, "booking.checked_in", "Booking", booking._id);
  res.json(booking);
});

router.patch("/:id/cancel", protect, async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  if (req.user.role === "customer" && !booking.customer.equals(req.user._id)) return res.status(403).json({ message: "Forbidden" });
  booking.status = "cancelled";
  booking.paymentStatus = booking.paymentStatus === "paid" ? "refunded" : booking.paymentStatus;
  await booking.save();
  await Showtime.updateOne({ _id: booking.showtime }, { $set: { "seats.$[seat].status": "available" } }, { arrayFilters: [{ "seat.seatNo": { $in: booking.seats } }] });
  await audit(req, "booking.cancelled", "Booking", booking._id);
  res.json(booking);
});

router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  const booking = await Booking.findByIdAndDelete(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  await audit(req, "booking.deleted", "Booking", booking._id);
  res.json({ message: "Booking deleted" });
});

export default router;
