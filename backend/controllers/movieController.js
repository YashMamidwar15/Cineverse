const tmdbService = require("../services/tmdbService");
const availabilityService = require("../services/availabilityService");
const { getTmdbConfig } = require("../config/tmdb");
const { isPositiveInt, parsePage, sanitizeString } = require("../utils/validators");

function getTmdbStatus(req, res) {
  const cfg = getTmdbConfig();
  res.json({
    configured: cfg.isConfigured,
    authMode: cfg.readAccessToken ? "bearer_token" : cfg.apiKey ? "api_key" : "none"
  });
}

async function getGenres(req, res, next) {
  try {
    const data = await tmdbService.getGenres();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getNowShowing(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";
    const data = await availabilityService.getNowShowingPage(page, { forceRefresh });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getNowPlaying(req, res, next) {
  return getNowShowing(req, res, next);
}

async function getPopular(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const data = await tmdbService.getPopular(page);
    const results = await availabilityService.annotateMoviesWithAvailability(data.results);
    res.json({ ...data, results });
  } catch (err) {
    next(err);
  }
}

async function getUpcoming(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const todayStr = availabilityService.getTodayDateString();
    const data = await tmdbService.getUpcoming(page);

    // Keep strictly upcoming (unreleased) movies so Upcoming never shows bookable films
    const seen = new Set();
    let upcomingOnly = (data.results || []).filter((m) => {
      const isFuture = !m.releaseDate || m.releaseDate > todayStr;
      if (!isFuture || seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });

    // If TMDB's regional overlap left fewer than 8 future movies on page 1, pull next pages
    if (page === 1 && upcomingOnly.length < 8 && (data.totalPages || 1) > 1) {
      const maxExtra = Math.min(data.totalPages, 3);
      for (let p = 2; p <= maxExtra && upcomingOnly.length < 12; p++) {
        try {
          const extra = await tmdbService.getUpcoming(p);
          for (const m of extra.results || []) {
            if ((!m.releaseDate || m.releaseDate > todayStr) && !seen.has(m.id)) {
              seen.add(m.id);
              upcomingOnly.push(m);
            }
          }
        } catch {
          break;
        }
      }
    }

    const results = upcomingOnly.map((m) => ({
      ...m,
      isBookable: false,
      bookingStatus: "upcoming",
      bookingMessage: availabilityService.COMING_SOON_MESSAGE,
      availableCinemasCount: 0
    }));

    res.json({
      ...data,
      totalResults: results.length,
      results
    });
  } catch (err) {
    next(err);
  }
}

async function getTopRated(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const data = await tmdbService.getTopRated(page);
    const results = await availabilityService.annotateMoviesWithAvailability(data.results);
    res.json({ ...data, results });
  } catch (err) {
    next(err);
  }
}

async function getTrending(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const timeWindow = req.query.window === "day" ? "day" : "week";
    const data = await tmdbService.getTrending(timeWindow, page);
    const results = await availabilityService.annotateMoviesWithAvailability(data.results);
    res.json({ ...data, results });
  } catch (err) {
    next(err);
  }
}

async function searchMovies(req, res, next) {
  try {
    const query = sanitizeString(req.query.query || req.query.q, 120);
    if (!query) {
      return res.status(400).json({
        error: "INVALID_QUERY",
        message: "Please provide a search query (?query=)."
      });
    }
    const page = parsePage(req.query.page, 1);
    const year = req.query.year && /^\d{4}$/.test(String(req.query.year)) ? req.query.year : undefined;
    const data = await tmdbService.searchMovies(query, page, year);
    const results = await availabilityService.annotateMoviesWithAvailability(data.results);
    res.json({ query, ...data, results });
  } catch (err) {
    next(err);
  }
}

async function discoverMovies(req, res, next) {
  try {
    const page = parsePage(req.query.page, 1);
    const genre = req.query.genre && /^[\d,]+$/.test(String(req.query.genre)) ? String(req.query.genre) : undefined;
    const sortBy = sanitizeString(req.query.sort_by || req.query.sortBy, 40) || "popularity.desc";
    const year = req.query.year && /^\d{4}$/.test(String(req.query.year)) ? String(req.query.year) : undefined;
    const minRating =
      req.query.min_rating && !Number.isNaN(Number(req.query.min_rating))
        ? Math.min(Math.max(Number(req.query.min_rating), 0), 10)
        : undefined;
    const originalLanguage =
      req.query.lang && /^[a-z]{2}$/.test(String(req.query.lang)) ? String(req.query.lang) : undefined;

    const data = await tmdbService.discoverMovies({
      page,
      genre,
      sortBy,
      year,
      minRating,
      originalLanguage
    });
    const results = await availabilityService.annotateMoviesWithAvailability(data.results);
    res.json({ ...data, results });
  } catch (err) {
    next(err);
  }
}

async function getMovieDetails(req, res, next) {
  try {
    if (!isPositiveInt(req.params.id)) {
      return res.status(400).json({ error: "INVALID_MOVIE_ID", message: "Movie ID must be a positive integer." });
    }
    const includeExtras = req.query.full === "true" || req.query.full === "1";
    const forceRefresh = req.query.refresh === "true" || req.query.refresh === "1";
    const raw = await tmdbService.getMovieDetails(Number(req.params.id), includeExtras);
    const data = await availabilityService.annotateMovieDetailsWithAvailability(raw, { forceRefresh });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getMovieCredits(req, res, next) {
  try {
    if (!isPositiveInt(req.params.id)) {
      return res.status(400).json({ error: "INVALID_MOVIE_ID", message: "Movie ID must be a positive integer." });
    }
    const data = await tmdbService.getMovieCredits(Number(req.params.id));
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getMovieVideos(req, res, next) {
  try {
    if (!isPositiveInt(req.params.id)) {
      return res.status(400).json({ error: "INVALID_MOVIE_ID", message: "Movie ID must be a positive integer." });
    }
    const data = await tmdbService.getMovieVideos(Number(req.params.id));
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getSimilarMovies(req, res, next) {
  try {
    if (!isPositiveInt(req.params.id)) {
      return res.status(400).json({ error: "INVALID_MOVIE_ID", message: "Movie ID must be a positive integer." });
    }
    const page = parsePage(req.query.page, 1);
    const data = await tmdbService.getSimilarMovies(Number(req.params.id), page);
    const results = await availabilityService.annotateMoviesWithAvailability(data.results);
    res.json({ ...data, results });
  } catch (err) {
    next(err);
  }
}

async function getRecommendedMovies(req, res, next) {
  try {
    if (!isPositiveInt(req.params.id)) {
      return res.status(400).json({ error: "INVALID_MOVIE_ID", message: "Movie ID must be a positive integer." });
    }
    const page = parsePage(req.query.page, 1);
    const data = await tmdbService.getRecommendedMovies(Number(req.params.id), page);
    const results = await availabilityService.annotateMoviesWithAvailability(data.results);
    res.json({ ...data, results });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTmdbStatus,
  getGenres,
  getNowShowing,
  getNowPlaying,
  getPopular,
  getUpcoming,
  getTopRated,
  getTrending,
  searchMovies,
  discoverMovies,
  getMovieDetails,
  getMovieCredits,
  getMovieVideos,
  getSimilarMovies,
  getRecommendedMovies
};
