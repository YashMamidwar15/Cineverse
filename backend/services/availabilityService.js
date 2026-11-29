/**
 * CineVerse — Theatrical Availability & Booking Eligibility Service
 *
 * Strictly enforces that ticket booking is ONLY allowed when ALL of the
 * following hold:
 *   1. The movie is currently listed in TMDB's GET /movie/now_playing.
 *   2. Its theatrical release date is valid and has arrived (<= today).
 *   3. CineVerse has at least one enabled cinema & showtime configured for it.
 *
 * Uses a short-lived TTL index (never cached permanently) so expired movies
 * cannot remain bookable.
 */

const tmdbService = require("./tmdbService");
const { getConfiguredCinemasForMovie, hasConfiguredShowtimes } = require("../config/cinemas");
const { isValidDateString } = require("../utils/validators");

const BOOKING_UNAVAILABLE_MESSAGE = "This movie is currently not available for theatrical booking.";
const COMING_SOON_MESSAGE = "This movie has not been released in theatres yet.";
const NO_SHOWTIMES_MESSAGE = "This movie is currently not available for theatrical booking — no cinema showtimes are configured.";

// Short-lived cache for TMDB Now Playing IDs (default 2 minutes, never permanent)
const INDEX_TTL_MS = Number(process.env.NOW_SHOWING_CACHE_TTL_MS) || 2 * 60 * 1000;
const INDEX_MAX_PAGES = 3;

let nowPlayingIndex = {
  fetchedAt: 0,
  expiresAt: 0,
  moviesById: new Map()
};
let indexRefreshPromise = null;

function getTodayDateString(now = new Date()) {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getMovieId(movie) {
  const raw = movie?.id ?? movie?.movieId ?? movie?.tmdbId;
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function getReleaseDate(movie) {
  const raw = movie?.releaseDate ?? movie?.release_date ?? "";
  return typeof raw === "string" ? raw.trim() : "";
}

function isFutureReleaseDate(releaseDate, todayStr = getTodayDateString()) {
  if (!isValidDateString(releaseDate)) return false;
  return releaseDate > todayStr;
}

function hasReleaseDateArrived(releaseDate, todayStr = getTodayDateString()) {
  if (!isValidDateString(releaseDate)) return false;
  return releaseDate <= todayStr;
}

/**
 * Reusable core eligibility function.
 *
 * @param {object} movie - Movie object containing id/movieId and releaseDate
 * @param {object} [options]
 * @param {Set<number>|Map<number, object>} [options.nowPlayingIds] - Active TMDB now_playing collection
 * @param {string} [options.todayStr] - YYYY-MM-DD reference date (defaults to today)
 * @param {boolean} [options.assumeInNowPlaying] - Only true when movie was just returned from /movie/now_playing
 * @returns {boolean}
 */
function isCurrentlyBookable(movie, options = {}) {
  const result = evaluateMovieAvailability(movie, options);
  return result.bookable;
}

/**
 * Full availability evaluation returning booking status and human-readable reason.
 * Status values: "now_showing" | "upcoming" | "unavailable"
 */
function evaluateMovieAvailability(movie, options = {}) {
  const todayStr = options.todayStr || getTodayDateString();
  const movieId = getMovieId(movie);
  const releaseDate = getReleaseDate(movie);

  if (!movieId) {
    return {
      bookable: false,
      status: "unavailable",
      message: BOOKING_UNAVAILABLE_MESSAGE,
      isInNowPlaying: false,
      isUpcoming: false,
      hasConfiguredShowtimes: false,
      availableCinemasCount: 0
    };
  }

  // Determine whether the movie is in TMDB's Now Playing catalogue
  let isInNowPlaying = false;
  if (options.assumeInNowPlaying === true) {
    isInNowPlaying = true;
  } else if (options.nowPlayingIds instanceof Map || options.nowPlayingIds instanceof Set) {
    isInNowPlaying = options.nowPlayingIds.has(movieId);
  } else if (nowPlayingIndex.expiresAt > Date.now()) {
    isInNowPlaying = nowPlayingIndex.moviesById.has(movieId);
  }

  // If the release date is strictly in the future, it is ALWAYS "upcoming" (never bookable)
  if (isFutureReleaseDate(releaseDate, todayStr)) {
    return {
      bookable: false,
      status: "upcoming",
      message: COMING_SOON_MESSAGE,
      isInNowPlaying,
      isUpcoming: true,
      hasConfiguredShowtimes: false,
      availableCinemasCount: 0
    };
  }

  // Release date must exist and have arrived
  if (!hasReleaseDateArrived(releaseDate, todayStr)) {
    return {
      bookable: false,
      status: releaseDate === "" ? "upcoming" : "unavailable",
      message: releaseDate === "" ? COMING_SOON_MESSAGE : BOOKING_UNAVAILABLE_MESSAGE,
      isInNowPlaying,
      isUpcoming: releaseDate === "",
      hasConfiguredShowtimes: false,
      availableCinemasCount: 0
    };
  }

  // Must actively appear in TMDB Now Playing (past release date alone is NOT enough)
  if (!isInNowPlaying) {
    return {
      bookable: false,
      status: "unavailable",
      message: BOOKING_UNAVAILABLE_MESSAGE,
      isInNowPlaying: false,
      isUpcoming: false,
      hasConfiguredShowtimes: false,
      availableCinemasCount: 0
    };
  }

  // Must also have at least one configured cinema & showtime in CineVerse
  const configuredCinemas = getConfiguredCinemasForMovie(movieId);
  if (!hasConfiguredShowtimes(movieId) || configuredCinemas.length === 0) {
    return {
      bookable: false,
      status: "unavailable",
      message: NO_SHOWTIMES_MESSAGE,
      isInNowPlaying: true,
      isUpcoming: false,
      hasConfiguredShowtimes: false,
      availableCinemasCount: 0
    };
  }

  return {
    bookable: true,
    status: "now_showing",
    message: `Now showing across ${configuredCinemas.length} CineVerse demo venue${configuredCinemas.length === 1 ? "" : "s"}.`,
    isInNowPlaying: true,
    isUpcoming: false,
    hasConfiguredShowtimes: true,
    availableCinemasCount: configuredCinemas.length
  };
}

function clearAvailabilityCache() {
  nowPlayingIndex = {
    fetchedAt: 0,
    expiresAt: 0,
    moviesById: new Map()
  };
}

/**
 * Loads up to INDEX_MAX_PAGES from TMDB GET /movie/now_playing with a short TTL.
 */
async function getNowShowingIndex({ forceRefresh = false } = {}) {
  if (!forceRefresh && nowPlayingIndex.expiresAt > Date.now() && nowPlayingIndex.moviesById.size > 0) {
    return nowPlayingIndex;
  }

  if (!forceRefresh && indexRefreshPromise) {
    return indexRefreshPromise;
  }

  const refreshTask = (async () => {
    const moviesById = new Map();
    const firstPage = await tmdbService.getNowPlaying(1, { bypassCache: forceRefresh });
    for (const m of firstPage.results || []) {
      moviesById.set(m.id, m);
    }

    const pagesToFetch = Math.min(firstPage.totalPages || 1, INDEX_MAX_PAGES);
    if (pagesToFetch > 1) {
      const extraPages = [];
      for (let p = 2; p <= pagesToFetch; p++) {
        extraPages.push(tmdbService.getNowPlaying(p, { bypassCache: forceRefresh }));
      }
      const settled = await Promise.allSettled(extraPages);
      for (const res of settled) {
        if (res.status === "fulfilled") {
          for (const m of res.value.results || []) {
            moviesById.set(m.id, m);
          }
        }
      }
    }

    const now = Date.now();
    nowPlayingIndex = {
      fetchedAt: now,
      expiresAt: now + INDEX_TTL_MS,
      moviesById
    };
    return nowPlayingIndex;
  })();

  indexRefreshPromise = refreshTask;
  try {
    return await refreshTask;
  } finally {
    if (indexRefreshPromise === refreshTask) {
      indexRefreshPromise = null;
    }
  }
}

/**
 * Powers GET /api/movies/now-showing.
 * Fetches TMDB /movie/now_playing for the requested page and filters strictly
 * through isCurrentlyBookable().
 */
async function getNowShowingPage(page = 1, { forceRefresh = false } = {}) {
  const data = await tmdbService.getNowPlaying(page, { bypassCache: forceRefresh });
  const todayStr = getTodayDateString();

  // Also keep page-1 results fresh inside the shared index
  if (page === 1) {
    const now = Date.now();
    const updatedMap = new Map(nowPlayingIndex.moviesById);
    for (const m of data.results || []) {
      updatedMap.set(m.id, m);
    }
    nowPlayingIndex = {
      fetchedAt: now,
      expiresAt: now + INDEX_TTL_MS,
      moviesById: updatedMap
    };
  }

  const eligibleResults = [];
  for (const movie of data.results || []) {
    const avail = evaluateMovieAvailability(movie, {
      assumeInNowPlaying: true,
      todayStr
    });
    if (avail.bookable) {
      eligibleResults.push({
        ...movie,
        isBookable: true,
        bookingStatus: avail.status,
        bookingMessage: avail.message,
        availableCinemasCount: avail.availableCinemasCount
      });
    }
  }

  return {
    page: data.page,
    totalPages: data.totalPages,
    totalResults: eligibleResults.length,
    tmdbTotalResults: data.totalResults,
    dates: data.dates || null,
    refreshedAt: new Date().toISOString(),
    results: eligibleResults
  };
}

/**
 * Annotates any list of discovery/search movies with live theatrical availability.
 * Fails closed (isBookable: false) if the Now Playing index cannot be verified.
 */
async function annotateMoviesWithAvailability(movies, { forceRefresh = false } = {}) {
  if (!Array.isArray(movies) || movies.length === 0) return [];

  let nowPlayingIds = new Map();
  try {
    const idx = await getNowShowingIndex({ forceRefresh });
    nowPlayingIds = idx.moviesById;
  } catch {
    // Fail closed: never mark movies bookable when Now Playing cannot be verified
    nowPlayingIds = new Map();
  }

  const todayStr = getTodayDateString();
  return movies.map((movie) => {
    const avail = evaluateMovieAvailability(movie, { nowPlayingIds, todayStr });
    return {
      ...movie,
      isBookable: avail.bookable,
      bookingStatus: avail.status,
      bookingMessage: avail.message,
      availableCinemasCount: avail.availableCinemasCount
    };
  });
}

/**
 * Annotates a single movie detail object (including its similar & recommended lists).
 */
async function annotateMovieDetailsWithAvailability(movie, { forceRefresh = false } = {}) {
  if (!movie) return movie;

  let nowPlayingIds = new Map();
  try {
    const idx = await getNowShowingIndex({ forceRefresh });
    nowPlayingIds = idx.moviesById;
  } catch {
    nowPlayingIds = new Map();
  }

  const todayStr = getTodayDateString();
  const avail = evaluateMovieAvailability(movie, { nowPlayingIds, todayStr });

  const annotated = {
    ...movie,
    isBookable: avail.bookable,
    bookingStatus: avail.status,
    bookingMessage: avail.message,
    availableCinemasCount: avail.availableCinemasCount
  };

  if (Array.isArray(movie.similar)) {
    annotated.similar = movie.similar.map((m) => {
      const s = evaluateMovieAvailability(m, { nowPlayingIds, todayStr });
      return {
        ...m,
        isBookable: s.bookable,
        bookingStatus: s.status,
        bookingMessage: s.message,
        availableCinemasCount: s.availableCinemasCount
      };
    });
  }

  if (Array.isArray(movie.recommendations)) {
    annotated.recommendations = movie.recommendations.map((m) => {
      const r = evaluateMovieAvailability(m, { nowPlayingIds, todayStr });
      return {
        ...m,
        isBookable: r.bookable,
        bookingStatus: r.status,
        bookingMessage: r.message,
        availableCinemasCount: r.availableCinemasCount
      };
    });
  }

  return annotated;
}

/**
 * Authoritative backend gate called before showing booking seats or creating a booking.
 */
async function validateBookingEligibilityByMovieId(movieId, { forceRefresh = false } = {}) {
  const numId = Number(movieId);
  if (!Number.isInteger(numId) || numId <= 0) {
    return {
      bookable: false,
      status: "unavailable",
      message: BOOKING_UNAVAILABLE_MESSAGE,
      movie: null,
      cinemas: []
    };
  }

  const idx = await getNowShowingIndex({ forceRefresh });
  const nowPlayingMovie = idx.moviesById.get(numId);

  if (!nowPlayingMovie) {
    // Optionally inspect details to distinguish upcoming vs unavailable (best effort)
    let status = "unavailable";
    let message = BOOKING_UNAVAILABLE_MESSAGE;
    try {
      const details = await tmdbService.getMovieDetails(numId, false);
      if (isFutureReleaseDate(details.releaseDate)) {
        status = "upcoming";
        message = COMING_SOON_MESSAGE;
      }
    } catch {
      // keep default unavailable message
    }
    return {
      bookable: false,
      status,
      message,
      movie: null,
      cinemas: []
    };
  }

  const avail = evaluateMovieAvailability(nowPlayingMovie, {
    nowPlayingIds: idx.moviesById
  });
  const cinemas = avail.bookable ? getConfiguredCinemasForMovie(numId) : [];

  return {
    ...avail,
    movie: nowPlayingMovie,
    cinemas
  };
}

module.exports = {
  BOOKING_UNAVAILABLE_MESSAGE,
  COMING_SOON_MESSAGE,
  NO_SHOWTIMES_MESSAGE,
  getTodayDateString,
  isCurrentlyBookable,
  evaluateMovieAvailability,
  getNowShowingIndex,
  getNowShowingPage,
  annotateMoviesWithAvailability,
  annotateMovieDetailsWithAvailability,
  validateBookingEligibilityByMovieId,
  clearAvailabilityCache
};
