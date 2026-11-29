const { getTmdbConfig, buildImageUrl } = require("../config/tmdb");

const CACHE_MAX_ENTRIES = 300;
const TTL = {
  LIST: 5 * 60 * 1000,      // 5 minutes
  DETAILS: 10 * 60 * 1000,  // 10 minutes
  SEARCH: 2 * 60 * 1000,    // 2 minutes
  GENRES: 60 * 60 * 1000    // 60 minutes
};

const cache = new Map();
const inFlight = new Map();

function createTmdbError(message, statusCode, code) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data, ttlMs) {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function clearTmdbCache() {
  cache.clear();
}

async function tmdbFetch(endpoint, params = {}, ttlMs = TTL.LIST) {
  const cfg = getTmdbConfig();
  if (!cfg.isConfigured) {
    throw createTmdbError(
      "TMDB API credentials are not configured yet. Add TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY to your .env file and restart the server.",
      503,
      "TMDB_NOT_CONFIGURED"
    );
  }

  const searchParams = new URLSearchParams();
  searchParams.set("language", params.language || "en-US");
  for (const [k, v] of Object.entries(params)) {
    if (k === "language" || v === undefined || v === null || v === "") continue;
    searchParams.set(k, String(v));
  }

  const cacheKey = `${cfg.baseUrl}${endpoint}?${searchParams.toString()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  // Deduplicate identical concurrent requests
  if (inFlight.has(cacheKey)) {
    return inFlight.get(cacheKey);
  }

  const requestPromise = (async () => {
    const headers = { Accept: "application/json" };
    if (cfg.readAccessToken) {
      headers.Authorization = `Bearer ${cfg.readAccessToken}`;
    } else if (cfg.apiKey) {
      searchParams.set("api_key", cfg.apiKey);
    }

    const url = `${cfg.baseUrl}${endpoint}?${searchParams.toString()}`;
    const maxAttempts = 3;

    try {
      let lastError = null;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);

        try {
          const response = await fetch(url, { headers, signal: controller.signal });
          clearTimeout(timeout);

          if (!response.ok) {
            let tmdbMsg = `TMDB responded with HTTP ${response.status}`;
            try {
              const errBody = await response.json();
              if (errBody?.status_message) tmdbMsg = errBody.status_message;
            } catch {
              // ignore JSON parse errors
            }

            if (response.status === 401) {
              throw createTmdbError(
                "Invalid TMDB API credentials. Please check TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY in .env.",
                502,
                "TMDB_UNAUTHORIZED"
              );
            }
            if (response.status === 404) {
              throw createTmdbError("The requested movie could not be found on TMDB.", 404, "TMDB_NOT_FOUND");
            }
            if (response.status === 429 || response.status >= 500) {
              const retryableErr = createTmdbError(
                response.status === 429
                  ? "TMDB rate limit reached. Please try again shortly."
                  : `TMDB API error: ${tmdbMsg}`,
                response.status === 429 ? 429 : 502,
                response.status === 429 ? "TMDB_RATE_LIMITED" : "TMDB_ERROR"
              );
              retryableErr.retryable = true;
              throw retryableErr;
            }
            throw createTmdbError(`TMDB API error: ${tmdbMsg}`, 502, "TMDB_ERROR");
          }

          const data = await response.json();
          setCached(cacheKey, data, ttlMs);
          return data;
        } catch (err) {
          clearTimeout(timeout);
          const isNetworkOrTimeout = err.name === "AbortError" || !err.statusCode;
          const canRetry = attempt < maxAttempts && (isNetworkOrTimeout || err.retryable);
          if (canRetry) {
            lastError = err;
            await new Promise((resolve) => setTimeout(resolve, attempt * 300));
            continue;
          }
          if (err.name === "AbortError") {
            throw createTmdbError("TMDB request timed out. Please try again.", 504, "TMDB_TIMEOUT");
          }
          if (err.statusCode) throw err;
          throw createTmdbError(
            `Could not connect to TMDB API: ${err.message}`,
            502,
            "TMDB_UNAVAILABLE"
          );
        }
      }
      throw lastError || createTmdbError("Could not connect to TMDB API.", 502, "TMDB_UNAVAILABLE");
    } finally {
      inFlight.delete(cacheKey);
    }
  })();

  inFlight.set(cacheKey, requestPromise);
  return requestPromise;
}

function normalizeMovieSummary(m) {
  return {
    id: m.id,
    title: m.title || m.original_title || "Untitled",
    originalTitle: m.original_title || m.title || "",
    overview: m.overview || "No overview available.",
    posterPath: m.poster_path || null,
    posterUrl: buildImageUrl(m.poster_path, "w500"),
    backdropPath: m.backdrop_path || null,
    backdropUrl: buildImageUrl(m.backdrop_path, "w1280"),
    releaseDate: m.release_date || "",
    releaseYear: m.release_date ? m.release_date.slice(0, 4) : "TBA",
    voteAverage: typeof m.vote_average === "number" ? Number(m.vote_average.toFixed(1)) : 0,
    voteCount: m.vote_count || 0,
    popularity: m.popularity || 0,
    originalLanguage: m.original_language || "en",
    genreIds: Array.isArray(m.genre_ids) ? m.genre_ids : (m.genres ? m.genres.map((g) => g.id) : []),
    genres: Array.isArray(m.genres) ? m.genres : []
  };
}

function normalizePaginated(data) {
  return {
    page: data.page || 1,
    totalPages: Math.min(data.total_pages || 1, 500),
    totalResults: data.total_results || 0,
    results: Array.isArray(data.results) ? data.results.map(normalizeMovieSummary) : []
  };
}

function normalizeCredits(data) {
  const cast = Array.isArray(data.cast)
    ? data.cast.slice(0, 16).map((c) => ({
        id: c.id,
        name: c.name,
        character: c.character || "",
        profilePath: c.profile_path || null,
        profileUrl: buildImageUrl(c.profile_path, "w185"),
        order: c.order
      }))
    : [];

  const crew = Array.isArray(data.crew) ? data.crew : [];
  const directors = crew
    .filter((m) => m.job === "Director")
    .map((d) => ({
      id: d.id,
      name: d.name,
      profilePath: d.profile_path || null,
      profileUrl: buildImageUrl(d.profile_path, "w185")
    }));

  const writers = crew
    .filter((m) => ["Writer", "Screenplay", "Story"].includes(m.job))
    .slice(0, 4)
    .map((w) => ({ id: w.id, name: w.name, job: w.job }));

  return { cast, directors, writers };
}

function normalizeVideos(data) {
  const raw = Array.isArray(data.results) ? data.results : [];
  const youtubeVideos = raw
    .filter((v) => v.site === "YouTube" && v.key)
    .map((v) => ({
      id: v.id,
      key: v.key,
      name: v.name,
      type: v.type,
      official: Boolean(v.official),
      publishedAt: v.published_at || "",
      embedUrl: `https://www.youtube.com/embed/${v.key}?autoplay=1&rel=0`,
      watchUrl: `https://www.youtube.com/watch?v=${v.key}`
    }));

  const officialTrailer =
    youtubeVideos.find((v) => v.type === "Trailer" && v.official) ||
    youtubeVideos.find((v) => v.type === "Trailer") ||
    youtubeVideos.find((v) => v.type === "Teaser") ||
    youtubeVideos[0] ||
    null;

  return {
    trailer: officialTrailer,
    videos: youtubeVideos
  };
}

function normalizeMovieDetails(m) {
  const base = normalizeMovieSummary(m);
  const details = {
    ...base,
    tagline: m.tagline || "",
    runtime: m.runtime || null,
    status: m.status || "",
    budget: m.budget || 0,
    revenue: m.revenue || 0,
    homepage: m.homepage || "",
    imdbId: m.imdb_id || null,
    spokenLanguages: Array.isArray(m.spoken_languages)
      ? m.spoken_languages.map((l) => l.english_name || l.name).filter(Boolean)
      : [],
    productionCompanies: Array.isArray(m.production_companies)
      ? m.production_companies.slice(0, 4).map((c) => c.name)
      : []
  };

  if (m.credits) details.credits = normalizeCredits(m.credits);
  if (m.videos) details.videos = normalizeVideos(m.videos);
  if (m.similar) details.similar = normalizePaginated(m.similar).results.slice(0, 10);
  if (m.recommendations) details.recommendations = normalizePaginated(m.recommendations).results.slice(0, 10);

  return details;
}

async function getPopular(page = 1) {
  const data = await tmdbFetch("/movie/popular", { page }, TTL.LIST);
  return normalizePaginated(data);
}

async function getNowPlaying(page = 1) {
  const data = await tmdbFetch("/movie/now_playing", { page }, TTL.LIST);
  return normalizePaginated(data);
}

async function getUpcoming(page = 1) {
  const data = await tmdbFetch("/movie/upcoming", { page }, TTL.LIST);
  return normalizePaginated(data);
}

async function getTopRated(page = 1) {
  const data = await tmdbFetch("/movie/top_rated", { page }, TTL.LIST);
  return normalizePaginated(data);
}

async function getTrending(timeWindow = "week", page = 1) {
  const safeWindow = timeWindow === "day" ? "day" : "week";
  const data = await tmdbFetch(`/trending/movie/${safeWindow}`, { page }, TTL.LIST);
  return normalizePaginated(data);
}

async function searchMovies(query, page = 1, year) {
  const data = await tmdbFetch(
    "/search/movie",
    {
      query,
      page,
      include_adult: "false",
      ...(year ? { primary_release_year: year } : {})
    },
    TTL.SEARCH
  );
  return normalizePaginated(data);
}

async function discoverMovies({ page = 1, genre, sortBy = "popularity.desc", year, minRating, originalLanguage } = {}) {
  const allowedSorts = new Set([
    "popularity.desc",
    "popularity.asc",
    "vote_average.desc",
    "vote_average.asc",
    "primary_release_date.desc",
    "primary_release_date.asc",
    "revenue.desc",
    "title.asc"
  ]);
  const safeSort = allowedSorts.has(sortBy) ? sortBy : "popularity.desc";

  const params = {
    page,
    include_adult: "false",
    include_video: "false",
    sort_by: safeSort
  };
  if (genre) params.with_genres = genre;
  if (year) params.primary_release_year = year;
  if (minRating) params["vote_average.gte"] = minRating;
  if (safeSort === "vote_average.desc") params["vote_count.gte"] = 100;
  if (originalLanguage) params.with_original_language = originalLanguage;

  const data = await tmdbFetch("/discover/movie", params, TTL.LIST);
  return normalizePaginated(data);
}

async function getGenres() {
  const data = await tmdbFetch("/genre/movie/list", {}, TTL.GENRES);
  return { genres: Array.isArray(data.genres) ? data.genres : [] };
}

async function getMovieDetails(id, includeExtras = false) {
  const params = includeExtras ? { append_to_response: "credits,videos,similar,recommendations" } : {};
  const data = await tmdbFetch(`/movie/${id}`, params, TTL.DETAILS);
  return normalizeMovieDetails(data);
}

async function getMovieCredits(id) {
  const data = await tmdbFetch(`/movie/${id}/credits`, {}, TTL.DETAILS);
  return normalizeCredits(data);
}

async function getMovieVideos(id) {
  const data = await tmdbFetch(`/movie/${id}/videos`, {}, TTL.DETAILS);
  return normalizeVideos(data);
}

async function getSimilarMovies(id, page = 1) {
  const data = await tmdbFetch(`/movie/${id}/similar`, { page }, TTL.DETAILS);
  return normalizePaginated(data);
}

async function getRecommendedMovies(id, page = 1) {
  const data = await tmdbFetch(`/movie/${id}/recommendations`, { page }, TTL.DETAILS);
  return normalizePaginated(data);
}

module.exports = {
  getPopular,
  getNowPlaying,
  getUpcoming,
  getTopRated,
  getTrending,
  searchMovies,
  discoverMovies,
  getGenres,
  getMovieDetails,
  getMovieCredits,
  getMovieVideos,
  getSimilarMovies,
  getRecommendedMovies,
  clearTmdbCache
};
