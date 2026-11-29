const express = require("express");
const {
  getCinemas,
  getOccupiedSeats,
  validatePromo,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking
} = require("../controllers/bookingController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Public booking info (cinemas, showtimes, occupied seats)
router.get("/cinemas", getCinemas);
router.get("/seats", getOccupiedSeats);

// Protected booking operations
router.post("/validate-promo", protect, validatePromo);
router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.get("/:id", protect, getBookingById);
router.patch("/:id/cancel", protect, cancelBooking);

module.exports = router;
