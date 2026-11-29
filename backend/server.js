const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const { connectDB } = require("./config/db");
const { getTmdbConfig } = require("./config/tmdb");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const movieRoutes = require("./routes/movieRoutes");
const favouriteRoutes = require("./routes/favouriteRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");

function normalizeOrigin(origin) {
  return String(origin || "").trim().replace(/\/+$/, "");
}

function getAllowedOrigins() {
  const configured = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  // Automatically trust Vercel's own deployment & production URLs
  if (process.env.VERCEL_URL) {
    configured.push(`https://${normalizeOrigin(process.env.VERCEL_URL)}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    configured.push(`https://${normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`);
  }

  return new Set(configured);
}

async function ensureDbConnected(req, res, next) {
  try {
    await connectDB();
    next();
  } catch (err) {
    err.statusCode = 503;
    err.code = "DB_UNAVAILABLE";
    err.message = "Database connection unavailable. Check MONGODB_URI and Atlas Network Access.";
    next(err);
  }
}

function createApp() {
  const app = express();

  // Required behind Vercel / reverse proxies for accurate protocol & secure cookies
  app.set("trust proxy", 1);

  // Security headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // CORS (supports same-origin, explicit CORS_ORIGIN, and Vercel preview/prod domains)
  app.use((req, res, next) => {
    const allowedOrigins = getAllowedOrigins();
    const requestHost = req.headers.host ? normalizeOrigin(`https://${req.headers.host}`) : "";
    const requestHttpHost = req.headers.host ? normalizeOrigin(`http://${req.headers.host}`) : "";

    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = normalizeOrigin(origin);
        if (
          allowedOrigins.size === 0 ||
          allowedOrigins.has(normalized) ||
          normalized === requestHost ||
          normalized === requestHttpHost
        ) {
          return callback(null, true);
        }
        const corsErr = new Error(`CORS origin not allowed: ${origin}`);
        corsErr.statusCode = 403;
        corsErr.code = "CORS_FORBIDDEN";
        return callback(corsErr);
      },
      credentials: true
    })(req, res, next);
  });

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  // Health & status check
  app.get("/api/health", (req, res) => {
    const tmdb = getTmdbConfig();
    res.json({
      status: "ok",
      service: "CineVerse API",
      environment: process.env.VERCEL ? "vercel-serverless" : process.env.NODE_ENV || "development",
      tmdbConfigured: tmdb.isConfigured,
      timestamp: new Date().toISOString()
    });
  });

  // TMDB movie routes (no DB required)
  app.use("/api/movies", movieRoutes);

  // MongoDB-backed routes (ensure cached DB connection is ready on serverless cold start)
  app.use("/api/auth", ensureDbConnected, authRoutes);
  app.use("/api/favourites", ensureDbConnected, favouriteRoutes);
  app.use("/api/bookings", ensureDbConnected, bookingRoutes);
  app.use("/api/users", ensureDbConnected, userRoutes);
  app.use("/api/admin", ensureDbConnected, adminRoutes);

  // Serve ONLY the frontend directory locally (on Vercel, CDN serves /frontend via vercel.json)
  if (!process.env.VERCEL) {
    const frontendDir = path.resolve(__dirname, "../frontend");
    app.use(express.static(frontendDir));

    // Backward-compatible page redirects from legacy URLs
    app.get("/user-dashboard.html", (req, res) => res.redirect(301, "/pages/profile.html"));
    app.get("/admin-dashboard.html", (req, res) => res.redirect(301, "/pages/admin.html"));
    app.get("/pages/home.html", (req, res) => res.redirect(302, "/"));
  }

  // API 404 & global error handling
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  try {
    await connectDB();
    const app = createApp();
    const server = app.listen(PORT, () => {
      const tmdb = getTmdbConfig();
      console.log(`\n🎬 CineVerse running at http://localhost:${PORT}`);
      console.log(`📂 Serving frontend from /frontend`);
      console.log(
        tmdb.isConfigured
          ? "🎞️  TMDB API: Configured"
          : "⚠️  TMDB API: Not configured yet — add TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY in .env"
      );
      console.log("");
    });
    return server;
  } catch (err) {
    console.error("❌ Failed to start CineVerse server:", err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { createApp, startServer };
