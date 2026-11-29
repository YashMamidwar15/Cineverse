const Favourite = require("../models/Favourite");
const availabilityService = require("../services/availabilityService");
const { buildImageUrl } = require("../config/tmdb");
const { isPositiveInt, sanitizeString } = require("../utils/validators");

function formatFavourite(doc) {
  return {
    id: doc._id.toString(),
    movieId: doc.movieId,
    title: doc.title,
    posterPath: doc.posterPath,
    posterUrl: buildImageUrl(doc.posterPath, "w500"),
    backdropPath: doc.backdropPath,
    backdropUrl: buildImageUrl(doc.backdropPath, "w1280"),
    releaseDate: doc.releaseDate || "",
    releaseYear: doc.releaseDate ? doc.releaseDate.slice(0, 4) : "TBA",
    voteAverage: doc.voteAverage || 0,
    overview: doc.overview || "",
    genres: doc.genres || [],
    createdAt: doc.createdAt
  };
}

async function getFavourites(req, res, next) {
  try {
    const items = await Favourite.find({ user: req.user._id }).sort({ createdAt: -1 });
    const formatted = items.map(formatFavourite);
    const annotated = await availabilityService.annotateMoviesWithAvailability(formatted);
    res.json({
      count: annotated.length,
      favourites: annotated
    });
  } catch (err) {
    next(err);
  }
}

async function checkFavourite(req, res, next) {
  try {
    if (!isPositiveInt(req.params.movieId)) {
      return res.status(400).json({ message: "Invalid movie ID." });
    }
    const exists = await Favourite.exists({
      user: req.user._id,
      movieId: Number(req.params.movieId)
    });
    res.json({ isFavourite: Boolean(exists) });
  } catch (err) {
    next(err);
  }
}

async function addFavourite(req, res, next) {
  try {
    const movieId = Number(req.body.movieId);
    const title = sanitizeString(req.body.title, 200);

    if (!isPositiveInt(movieId)) {
      return res.status(400).json({ message: "A valid TMDB movieId is required." });
    }
    if (!title) {
      return res.status(400).json({ message: "Movie title is required." });
    }

    const posterPath = typeof req.body.posterPath === "string" ? req.body.posterPath.trim() : null;
    const backdropPath = typeof req.body.backdropPath === "string" ? req.body.backdropPath.trim() : null;
    const releaseDate = sanitizeString(req.body.releaseDate, 20);
    const voteAverage = Number.isFinite(Number(req.body.voteAverage)) ? Number(Number(req.body.voteAverage).toFixed(1)) : 0;
    const overview = sanitizeString(req.body.overview, 1000);
    const genres = Array.isArray(req.body.genres)
      ? req.body.genres.slice(0, 6).map((g) => sanitizeString(typeof g === "string" ? g : g?.name, 40)).filter(Boolean)
      : [];

    const existing = await Favourite.findOne({ user: req.user._id, movieId });
    if (existing) {
      return res.status(200).json({
        message: "Already in favourites.",
        favourite: formatFavourite(existing)
      });
    }

    const fav = await Favourite.create({
      user: req.user._id,
      movieId,
      title,
      posterPath,
      backdropPath,
      releaseDate,
      voteAverage,
      overview,
      genres
    });

    res.status(201).json({
      message: `"${title}" added to favourites.`,
      favourite: formatFavourite(fav)
    });
  } catch (err) {
    next(err);
  }
}

async function removeFavourite(req, res, next) {
  try {
    if (!isPositiveInt(req.params.movieId)) {
      return res.status(400).json({ message: "Invalid movie ID." });
    }
    const deleted = await Favourite.findOneAndDelete({
      user: req.user._id,
      movieId: Number(req.params.movieId)
    });

    if (!deleted) {
      return res.status(404).json({ message: "Movie not found in your favourites." });
    }

    res.json({
      message: `"${deleted.title}" removed from favourites.`,
      movieId: deleted.movieId
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getFavourites,
  checkFavourite,
  addFavourite,
  removeFavourite
};
