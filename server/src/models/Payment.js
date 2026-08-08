import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    method: { type: String, enum: ["cash", "card", "online"], required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
    reference: String
  },
  { timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);
