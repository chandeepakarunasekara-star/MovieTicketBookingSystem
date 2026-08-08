import express from "express";
import { body } from "express-validator";
import Movie from "../models/Movie.js";
import { authorize, protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { audit } from "../utils/audit.js";

const router = express.Router();
const canManage = [protect, authorize("admin")];

const movieRules = [
  body("title").trim().isLength({ min: 1 }),
  body("slug").trim().isSlug(),
  body("synopsis").trim().isLength({ min: 10 }),
  body("language").trim().isLength({ min: 2 }),
  body("durationMinutes").isInt({ min: 1 }),
  validate
];

router.get("/", async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const movies = await Movie.find(filter).sort({ createdAt: -1 });
  res.json(movies);
});

router.get("/:id", async (req, res) => {
  const movie = await Movie.findById(req.params.id);
  if (!movie) return res.status(404).json({ message: "Movie not found" });
  res.json(movie);
});

router.post("/", canManage, movieRules, async (req, res) => {
  const movie = await Movie.create(req.body);
  await audit(req, "movie.created", "Movie", movie._id);
  res.status(201).json(movie);
});

router.put("/:id", canManage, movieRules, async (req, res) => {
  const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!movie) return res.status(404).json({ message: "Movie not found" });
  await audit(req, "movie.updated", "Movie", movie._id);
  res.json(movie);
});

router.delete("/:id", canManage, async (req, res) => {
  const movie = await Movie.findByIdAndUpdate(req.params.id, { status: "archived" }, { new: true });
  if (!movie) return res.status(404).json({ message: "Movie not found" });
  await audit(req, "movie.archived", "Movie", movie._id);
  res.json(movie);
});

export default router;
