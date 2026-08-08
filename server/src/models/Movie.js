import mongoose from "mongoose";

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    synopsis: { type: String, required: true },
    genre: [{ type: String, trim: true }],
    language: { type: String, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    rating: { type: String, default: "PG" },
    posterUrl: String,
    trailerUrl: String,
    releaseDate: Date,
    status: { type: String, enum: ["draft", "now_showing", "coming_soon", "archived"], default: "draft" },
    cast: [String],
    director: String
  },
  { timestamps: true }
);

export default mongoose.model("Movie", movieSchema);
