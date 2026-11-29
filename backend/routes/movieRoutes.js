const express = require("express");
const movieController = require("../controllers/movieController");

const router = express.Router();

// Static routes MUST be registered before /:id
router.get("/status", movieController.getTmdbStatus);
router.get("/genres", movieController.getGenres);
router.get("/now-showing", movieController.getNowShowing);
router.get("/popular", movieController.getPopular);
router.get("/now-playing", movieController.getNowPlaying);
router.get("/upcoming", movieController.getUpcoming);
router.get("/top-rated", movieController.getTopRated);
router.get("/trending", movieController.getTrending);
router.get("/search", movieController.searchMovies);
router.get("/discover", movieController.discoverMovies);

// Dynamic movie ID routes
router.get("/:id", movieController.getMovieDetails);
router.get("/:id/credits", movieController.getMovieCredits);
router.get("/:id/videos", movieController.getMovieVideos);
router.get("/:id/similar", movieController.getSimilarMovies);
router.get("/:id/recommendations", movieController.getRecommendedMovies);

module.exports = router;
