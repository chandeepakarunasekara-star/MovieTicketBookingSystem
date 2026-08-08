import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    showtime: { type: mongoose.Schema.Types.ObjectId, ref: "Showtime", required: true },
    seats: [{ type: String, required: true }],
    channel: { type: String, enum: ["online", "counter"], default: "online" },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentStatus: { type: String, enum: ["pending", "paid", "refunded"], default: "pending" },
    status: { type: String, enum: ["reserved", "confirmed", "checked_in", "cancelled"], default: "reserved" },
    checkedInAt: Date,
    notes: String
  },
  { timestamps: true }
);

export default mongoose.model("Booking", bookingSchema);
