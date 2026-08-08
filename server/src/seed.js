import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Booking from "./models/Booking.js";
import Movie from "./models/Movie.js";
import Payment from "./models/Payment.js";
import Showtime from "./models/Showtime.js";
import User from "./models/User.js";
import Setting from "./models/Setting.js";
import { createSeatMap } from "./utils/seats.js";

await connectDB();
await Promise.all([Booking.deleteMany(), Payment.deleteMany(), Showtime.deleteMany(), Movie.deleteMany(), User.deleteMany(), Setting.deleteMany()]);

const [admin, receptionist, customer] = await User.create([
  { name: "System Admin", email: "admin@cinemax.local", password: "Admin@12345", role: "admin" },
  { name: "Reception Desk", email: "reception@cinemax.local", password: "Reception@12345", role: "receptionist" },
  { name: "Demo Customer", email: "customer@cinemax.local", password: "Customer@12345", role: "customer", phone: "+94770000000" }
]);

const movies = await Movie.create([
  {
    title: "Neon Horizon",
    slug: "neon-horizon",
    synopsis: "A tense sci-fi mystery about a pilot racing across a city where memories can be traded.",
    genre: ["Sci-Fi", "Thriller"],
    language: "English",
    durationMinutes: 128,
    rating: "PG-13",
    posterUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=80",
    status: "now_showing",
    director: "Ava Fernando"
  },
  {
    title: "Monsoon Hearts",
    slug: "monsoon-hearts",
    synopsis: "A warm romantic drama following two chefs rebuilding an old family cinema during rainy season.",
    genre: ["Drama", "Romance"],
    language: "Sinhala",
    durationMinutes: 116,
    rating: "PG",
    posterUrl: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=900&q=80",
    status: "now_showing",
    director: "R. Jayasinghe"
  }
]);

const now = Date.now();
await Showtime.create([
  { movie: movies[0]._id, screen: "Screen 1", startsAt: new Date(now + 3600000), endsAt: new Date(now + 3600000 + 128 * 60000), basePrice: 1800, seats: createSeatMap() },
  { movie: movies[1]._id, screen: "Screen 2", startsAt: new Date(now + 7200000), endsAt: new Date(now + 7200000 + 116 * 60000), basePrice: 1500, seats: createSeatMap() }
]);

await Setting.create([
  { key: "taxRate", value: 0.08, description: "Ticket tax rate" },
  { key: "cancellationWindowHours", value: 2, description: "Minimum hours before showtime for customer cancellation" }
]);

console.log("Seed complete", { admin: admin.email, receptionist: receptionist.email, customer: customer.email });
await mongoose.disconnect();
