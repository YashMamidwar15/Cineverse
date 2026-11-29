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

function createApp() {
  const app = express();

  // Security headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // CORS (supports same-origin and explicit CORS_ORIGIN)
  const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"));
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  // Health & status check
  app.get("/api/health", (req, res) => {
    const tmdb = getTmdbConfig();
    res.json({
      status: "ok",
      service: "CineVerse API",
      tmdbConfigured: tmdb.isConfigured,
      timestamp: new Date().toISOString()
    });
  });

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/movies", movieRoutes);
  app.use("/api/favourites", favouriteRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/admin", adminRoutes);

  // Serve ONLY the frontend directory (never expose backend/ or .env)
  const frontendDir = path.resolve(__dirname, "../frontend");
  app.use(express.static(frontendDir));

  // Backward-compatible page redirects from legacy URLs
  app.get("/user-dashboard.html", (req, res) => res.redirect(301, "/pages/profile.html"));
  app.get("/admin-dashboard.html", (req, res) => res.redirect(301, "/pages/admin.html"));
  app.get("/pages/home.html", (req, res) => res.redirect(302, "/"));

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
