const Booking = require("../models/Booking");
const Offer = require("../models/Offer");
const Movie = require("../models/Movie");
const {
  CINEMAS,
  SEAT_LAYOUT,
  getCinemaById,
  getConfiguredCinemasForMovie,
  getAllValidSeatMap,
  getAvailableDates
} = require("../config/cinemas");
const { buildImageUrl } = require("../config/tmdb");
const availabilityService = require("../services/availabilityService");
const { generateBookingRef } = require("../utils/bookingRef");
const { isPositiveInt, isValidDateString, sanitizeString } = require("../utils/validators");

function formatBooking(doc) {
  return {
    id: doc._id.toString(),
    bookingRef: doc.bookingRef,
    movieId: doc.movieId,
    movieTitle: doc.movieTitle,
    moviePoster: doc.moviePoster,
    moviePosterUrl: buildImageUrl(doc.moviePoster, "w342"),
    cinemaId: doc.cinemaId,
    cinemaName: doc.cinemaName,
    city: doc.city,
    screen: doc.screen,
    date: doc.date,
    showtime: doc.showtime,
    seats: doc.seats,
    seatDetails: doc.seatDetails,
    subtotal: doc.subtotal,
    convenienceFee: doc.convenienceFee,
    discount: doc.discount,
    promoCode: doc.promoCode,
    totalAmount: doc.totalAmount,
    status: doc.status,
    isDemoBooking: doc.isDemoBooking,
    createdAt: doc.createdAt
  };
}

async function evaluatePromoCode(code, subtotal) {
  if (!code) return { offer: null, discount: 0, error: null };
  const normalized = sanitizeString(code, 30).toUpperCase();
  const offer = await Offer.findOne({ code: normalized });
  if (!offer) {
    return { offer: null, discount: 0, error: "Invalid promo code." };
  }
  if (offer.status !== "active") {
    return { offer: null, discount: 0, error: `Promo code "${normalized}" is currently ${offer.status}.` };
  }
  if (offer.expiryDate && new Date(offer.expiryDate) < new Date()) {
    return { offer: null, discount: 0, error: `Promo code "${normalized}" has expired.` };
  }
  if (subtotal < (offer.minAmount || 0)) {
    return {
      offer: null,
      discount: 0,
      error: `Minimum ticket subtotal of ₹${offer.minAmount} required for "${normalized}".`
    };
  }

  let discount = 0;
  if (offer.discountType === "percent") {
    discount = Math.round((subtotal * offer.discountValue) / 100);
  } else {
    discount = Math.min(offer.discountValue, subtotal);
  }
  return { offer, discount, error: null };
}

async function getCinemas(req, res, next) {
  try {
    const cityFilter = sanitizeString(req.query.city, 60).toLowerCase();
    const movieIdParam = req.query.movieId;

    let eligible = true;
    let bookingStatus = "now_showing";
    let eligibilityMessage = "";
    let pool = CINEMAS.filter((c) => c.enabled !== false && Array.isArray(c.showtimes) && c.showtimes.length > 0);

    if (movieIdParam !== undefined && movieIdParam !== "") {
      const movieId = Number(movieIdParam);
      if (!isPositiveInt(movieId)) {
        return res.status(400).json({ message: "Valid movieId is required." });
      }
      const check = await availabilityService.validateBookingEligibilityByMovieId(movieId, {
        forceRefresh: req.query.refresh === "true" || req.query.refresh === "1"
      });
      eligible = check.bookable;
      bookingStatus = check.status;
      eligibilityMessage = check.bookable ? check.message : availabilityService.BOOKING_UNAVAILABLE_MESSAGE;
      pool = check.bookable ? check.cinemas : [];
    }

    const cinemas = cityFilter
      ? pool.filter((c) => c.city.toLowerCase() === cityFilter)
      : pool;

    const activeOffers = await Offer.find({
      status: "active",
      expiryDate: { $gte: new Date() }
    })
      .select("title code discountType discountValue minAmount expiryDate")
      .sort({ createdAt: -1 });

    res.json({
      isDemoSystem: true,
      demoNotice:
        "Demonstration booking system using configurable sample cinemas and showtimes. Bookings are stored in MongoDB without real cinema ticketing or payment processing.",
      eligible,
      bookingStatus,
      eligibilityMessage,
      cities: [...new Set(pool.map((c) => c.city))],
      dates: getAvailableDates(7),
      seatLayout: SEAT_LAYOUT,
      cinemas,
      offers: activeOffers
    });
  } catch (err) {
    next(err);
  }
}

async function getOccupiedSeats(req, res, next) {
  try {
    const movieId = Number(req.query.movieId);
    const cinemaId = sanitizeString(req.query.cinemaId, 60);
    const date = sanitizeString(req.query.date, 20);
    const showtime = sanitizeString(req.query.showtime, 20);

    if (!isPositiveInt(movieId)) {
      return res.status(400).json({ message: "Valid movieId is required." });
    }

    // Independent backend eligibility validation
    const eligibility = await availabilityService.validateBookingEligibilityByMovieId(movieId);
    if (!eligibility.bookable) {
      return res.status(400).json({
        error: "MOVIE_NOT_BOOKABLE",
        bookingStatus: eligibility.status,
        message: availabilityService.BOOKING_UNAVAILABLE_MESSAGE,
        reason: eligibility.message
      });
    }

    const cinema = eligibility.cinemas.find((c) => c.id === cinemaId) || null;
    if (!cinema) {
      return res.status(400).json({
        error: "CINEMA_UNAVAILABLE",
        message: "Selected cinema does not have configured showtimes for this movie."
      });
    }
    if (!isValidDateString(date)) {
      return res.status(400).json({ message: "Valid date (YYYY-MM-DD) is required." });
    }
    if (!cinema.showtimes.includes(showtime)) {
      return res.status(400).json({ message: "Invalid showtime for selected cinema." });
    }

    const activeBookings = await Booking.find({
      movieId,
      cinemaId,
      date,
      showtime,
      isActiveSeatHold: true
    }).select("seats");

    const occupiedSeats = [...new Set(activeBookings.flatMap((b) => b.seats))];
    const seatMap = getAllValidSeatMap(cinema.priceMultiplier);
    const tiers = SEAT_LAYOUT.rows.map((r) => ({
      row: r.row,
      tier: r.tier,
      cols: r.cols,
      price: Math.round((r.price * cinema.priceMultiplier) / 10) * 10
    }));

    res.json({
      movieId,
      cinemaId,
      date,
      showtime,
      occupiedSeats,
      totalSeats: seatMap.size,
      availableCount: seatMap.size - occupiedSeats.length,
      convenienceFeePerSeat: SEAT_LAYOUT.convenienceFeePerSeat,
      rows: tiers
    });
  } catch (err) {
    next(err);
  }
}

async function validatePromo(req, res, next) {
  try {
    const code = sanitizeString(req.body.code, 30);
    const subtotal = Number(req.body.subtotal || 0);
    if (!code) {
      return res.status(400).json({ message: "Please enter a promo code." });
    }
    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return res.status(400).json({ message: "Select at least one seat before applying a promo code." });
    }

    const { offer, discount, error } = await evaluatePromoCode(code, subtotal);
    if (error) {
      return res.status(400).json({ message: error });
    }

    res.json({
      valid: true,
      code: offer.code,
      title: offer.title,
      discountType: offer.discountType,
      discountValue: offer.discountValue,
      discount,
      message: `Promo "${offer.code}" applied — you save ₹${discount}!`
    });
  } catch (err) {
    next(err);
  }
}

async function createBooking(req, res, next) {
  try {
    const movieId = Number(req.body.movieId);
    const requestedTitle = sanitizeString(req.body.movieTitle, 200);
    const requestedPoster = typeof req.body.moviePoster === "string" ? req.body.moviePoster.trim() : null;
    const cinemaId = sanitizeString(req.body.cinemaId, 60);
    const date = sanitizeString(req.body.date, 20);
    const showtime = sanitizeString(req.body.showtime, 20);
    const rawSeats = Array.isArray(req.body.seats) ? req.body.seats : [];
    const promoCodeInput = sanitizeString(req.body.promoCode, 30);

    if (!isPositiveInt(movieId)) {
      return res.status(400).json({ message: "A valid movieId is required." });
    }

    // Strict independent backend theatrical availability check (never trust frontend!)
    const eligibility = await availabilityService.validateBookingEligibilityByMovieId(movieId);
    if (!eligibility.bookable) {
      return res.status(400).json({
        error: "MOVIE_NOT_BOOKABLE",
        bookingStatus: eligibility.status,
        message: availabilityService.BOOKING_UNAVAILABLE_MESSAGE,
        reason: eligibility.message
      });
    }

    const movieTitle = eligibility.movie?.title || requestedTitle;
    const moviePoster = eligibility.movie?.posterPath || requestedPoster;

    if (!movieTitle) {
      return res.status(400).json({ message: "Movie title is required." });
    }

    // Confirm chosen cinema is enabled AND configured for this specific movie
    const configuredCinemas = getConfiguredCinemasForMovie(movieId);
    const cinema = configuredCinemas.find((c) => c.id === cinemaId) || null;
    if (!cinema || !getCinemaById(cinemaId)) {
      return res.status(400).json({
        error: "CINEMA_UNAVAILABLE",
        message: "Selected cinema is not configured for this movie."
      });
    }

    if (!isValidDateString(date)) {
      return res.status(400).json({ message: "Please select a valid show date (YYYY-MM-DD)." });
    }

    const validDates = getAvailableDates(14);
    if (!validDates.includes(date)) {
      return res.status(400).json({ message: "Bookings are only open for today and the next 13 days." });
    }

    if (!cinema.showtimes.includes(showtime)) {
      return res.status(400).json({ message: "Please select an available showtime for this cinema." });
    }

    const seats = [...new Set(rawSeats.map((s) => sanitizeString(String(s), 6).toUpperCase()).filter(Boolean))];
    if (seats.length === 0 || seats.length > SEAT_LAYOUT.maxSeatsPerBooking) {
      return res
        .status(400)
        .json({ message: `Please select between 1 and ${SEAT_LAYOUT.maxSeatsPerBooking} seats.` });
    }

    const validSeatMap = getAllValidSeatMap(cinema.priceMultiplier);
    const seatDetails = [];
    for (const code of seats) {
      const info = validSeatMap.get(code);
      if (!info) {
        return res.status(400).json({ message: `Seat "${code}" does not exist in this auditorium.` });
      }
      seatDetails.push({ seat: info.seat, tier: info.tier, price: info.price });
    }

    // Check existing active seat holds before creating
    const conflicting = await Booking.find({
      movieId,
      cinemaId,
      date,
      showtime,
      isActiveSeatHold: true,
      seats: { $in: seats }
    }).select("seats");

    if (conflicting.length > 0) {
      const takenSet = new Set(conflicting.flatMap((b) => b.seats));
      const takenRequested = seats.filter((s) => takenSet.has(s));
      return res.status(409).json({
        error: "SEATS_UNAVAILABLE",
        message: `Seat(s) ${takenRequested.join(", ")} are already booked for this showtime. Please pick different seats.`,
        conflictingSeats: takenRequested
      });
    }

    const subtotal = seatDetails.reduce((sum, s) => sum + s.price, 0);
    const convenienceFee = seats.length * SEAT_LAYOUT.convenienceFeePerSeat;

    let discount = 0;
    let appliedOffer = null;
    if (promoCodeInput) {
      const promoResult = await evaluatePromoCode(promoCodeInput, subtotal);
      if (promoResult.error) {
        return res.status(400).json({ message: promoResult.error });
      }
      appliedOffer = promoResult.offer;
      discount = promoResult.discount;
    }

    const totalAmount = Math.max(0, subtotal + convenienceFee - discount);
    const bookingRef = generateBookingRef();

    const booking = await Booking.create({
      bookingRef,
      user: req.user._id,
      movieId,
      movieTitle,
      moviePoster,
      cinemaId: cinema.id,
      cinemaName: cinema.name,
      city: cinema.city,
      screen: cinema.screen,
      date,
      showtime,
      seats,
      seatDetails,
      subtotal,
      convenienceFee,
      discount,
      promoCode: appliedOffer ? appliedOffer.code : null,
      totalAmount,
      status: "confirmed",
      isActiveSeatHold: true,
      isDemoBooking: true
    });

    if (appliedOffer) {
      await Offer.findByIdAndUpdate(appliedOffer._id, { $inc: { uses: 1 } });
    }

    // Store lightweight movie metadata snapshot asynchronously (non-blocking)
    Movie.findOneAndUpdate(
      { tmdbId: movieId },
      { $set: { tmdbId: movieId, title: movieTitle, posterPath: moviePoster } },
      { upsert: true }
    ).catch(() => {});

    res.status(201).json({
      message: "Demonstration booking confirmed!",
      booking: formatBooking(booking)
    });
  } catch (err) {
    next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const filter = { user: req.user._id };
    const statusParam = sanitizeString(req.query.status, 20);
    if (["confirmed", "pending", "cancelled"].includes(statusParam)) {
      filter.status = statusParam;
    }

    const bookings = await Booking.find(filter).sort({ createdAt: -1 });
    res.json({
      count: bookings.length,
      bookings: bookings.map(formatBooking)
    });
  } catch (err) {
    next(err);
  }
}

async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }
    const isOwner = booking.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view this booking." });
    }
    res.json({ booking: formatBooking(booking) });
  } catch (err) {
    next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const isOwner = booking.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "You are not authorized to cancel this booking." });
    }

    if (booking.status === "cancelled") {
      return res.status(400).json({ message: "Booking is already cancelled." });
    }

    booking.status = "cancelled";
    booking.isActiveSeatHold = false;
    await booking.save();

    res.json({
      message: "Booking cancelled and seats have been released.",
      booking: formatBooking(booking)
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCinemas,
  getOccupiedSeats,
  validatePromo,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking
};
