import mongoose from "mongoose";

const seatSchema = new mongoose.Schema(
  {
    seatNo: String,
    type: { type: String, enum: ["standard", "premium", "vip"], default: "standard" },
    status: { type: String, enum: ["available", "reserved", "sold", "blocked"], default: "available" }
  },
  { _id: false }
);

const showtimeSchema = new mongoose.Schema(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true },
    screen: { type: String, required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    basePrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["scheduled", "cancelled", "completed"], default: "scheduled" },
    seats: [seatSchema]
  },
  { timestamps: true }
);

showtimeSchema.index({ movie: 1, startsAt: 1 });

export default mongoose.model("Showtime", showtimeSchema);
