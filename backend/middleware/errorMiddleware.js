function notFound(req, res, next) {
  if (req.originalUrl.startsWith("/api/")) {
    return res.status(404).json({
      error: "NOT_FOUND",
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`
    });
  }
  next();
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || "Internal server error.";
  let errorCode = err.code || "SERVER_ERROR";

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    errorCode = "INVALID_ID";
    message = `Invalid identifier provided for ${err.path}.`;
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    errorCode = "VALIDATION_ERROR";
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(" ");
  }

  // MongoDB duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    errorCode = "DUPLICATE_KEY";
    if (err.message && err.message.includes("unique_active_seat_per_showtime")) {
      errorCode = "SEATS_UNAVAILABLE";
      message = "One or more selected seats were just booked by another user. Please choose different seats.";
    } else if (err.keyPattern?.email) {
      message = "An account with this email already exists.";
    } else if (err.keyPattern?.code) {
      message = "An offer with this promo code already exists.";
    } else if (err.keyPattern?.movieId) {
      message = "This movie is already in your favourites.";
    } else {
      message = "A duplicate record already exists.";
    }
  }

  if (process.env.NODE_ENV !== "test") {
    if (statusCode >= 500 && errorCode !== "TMDB_NOT_CONFIGURED") {
      console.error("🔥 Server Error:", err);
    }
  }

  res.status(statusCode).json({
    error: errorCode,
    message,
    ...(process.env.NODE_ENV === "development" && statusCode >= 500 ? { stack: err.stack } : {})
  });
}

module.exports = { notFound, errorHandler };
