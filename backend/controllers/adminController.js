const User = require("../models/User");
const Booking = require("../models/Booking");
const Favourite = require("../models/Favourite");
const Offer = require("../models/Offer");
const { sanitizeString } = require("../utils/validators");

async function getAdminOverview(req, res, next) {
  try {
    const [usersCount, activeUsersCount, bookings, favouritesCount, activeOffersCount] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ status: "active" }),
      Booking.find().populate("user", "name email").sort({ createdAt: -1 }),
      Favourite.countDocuments(),
      Offer.countDocuments({ status: "active" })
    ]);

    const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
    const cancelledBookings = bookings.filter((b) => b.status === "cancelled");
    const totalRevenue = confirmedBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalTickets = confirmedBookings.reduce((sum, b) => sum + (b.seats?.length || 0), 0);

    // Top booked movies
    const movieMap = new Map();
    for (const b of confirmedBookings) {
      const existing = movieMap.get(b.movieId) || {
        movieId: b.movieId,
        movieTitle: b.movieTitle,
        tickets: 0,
        revenue: 0,
        bookings: 0
      };
      existing.tickets += b.seats?.length || 0;
      existing.revenue += b.totalAmount || 0;
      existing.bookings += 1;
      movieMap.set(b.movieId, existing);
    }
    const topMovies = [...movieMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    // Revenue by city
    const cityMap = new Map();
    for (const b of confirmedBookings) {
      cityMap.set(b.city, (cityMap.get(b.city) || 0) + (b.totalAmount || 0));
    }
    const revenueByCity = [...cityMap.entries()]
      .map(([city, amount]) => ({ city, amount }))
      .sort((a, b) => b.amount - a.amount);

    const recentBookings = bookings.slice(0, 8).map((b) => ({
      id: b._id.toString(),
      bookingRef: b.bookingRef,
      userName: b.user?.name || "Deleted User",
      userEmail: b.user?.email || "",
      movieTitle: b.movieTitle,
      cinemaName: b.cinemaName,
      city: b.city,
      date: b.date,
      showtime: b.showtime,
      seats: b.seats,
      totalAmount: b.totalAmount,
      status: b.status,
      createdAt: b.createdAt
    }));

    res.json({
      stats: {
        totalRevenue,
        totalTickets,
        totalBookings: bookings.length,
        confirmedBookings: confirmedBookings.length,
        cancelledBookings: cancelledBookings.length,
        usersCount,
        activeUsersCount,
        favouritesCount,
        activeOffersCount
      },
      topMovies,
      revenueByCity,
      recentBookings
    });
  } catch (err) {
    next(err);
  }
}

async function getAllBookings(req, res, next) {
  try {
    const status = sanitizeString(req.query.status, 20);
    const search = sanitizeString(req.query.search, 100).toLowerCase();

    const query = {};
    if (["confirmed", "pending", "cancelled"].includes(status)) {
      query.status = status;
    }

    const bookings = await Booking.find(query).populate("user", "name email").sort({ createdAt: -1 });

    let formatted = bookings.map((b) => ({
      id: b._id.toString(),
      bookingRef: b.bookingRef,
      userName: b.user?.name || "Deleted User",
      userEmail: b.user?.email || "",
      movieId: b.movieId,
      movieTitle: b.movieTitle,
      cinemaName: b.cinemaName,
      city: b.city,
      date: b.date,
      showtime: b.showtime,
      seats: b.seats,
      totalAmount: b.totalAmount,
      promoCode: b.promoCode,
      status: b.status,
      createdAt: b.createdAt
    }));

    if (search) {
      formatted = formatted.filter(
        (b) =>
          b.bookingRef.toLowerCase().includes(search) ||
          b.userName.toLowerCase().includes(search) ||
          b.movieTitle.toLowerCase().includes(search) ||
          b.city.toLowerCase().includes(search)
      );
    }

    res.json({ count: formatted.length, bookings: formatted });
  } catch (err) {
    next(err);
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    const status = sanitizeString(req.body.status, 20);
    if (!["confirmed", "cancelled"].includes(status)) {
      return res.status(400).json({ message: 'Status must be "confirmed" or "cancelled".' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found." });

    booking.status = status;
    booking.isActiveSeatHold = status !== "cancelled";
    await booking.save();

    res.json({
      message: `Booking ${booking.bookingRef} marked as ${status}.`,
      booking: {
        id: booking._id.toString(),
        bookingRef: booking.bookingRef,
        status: booking.status
      }
    });
  } catch (err) {
    next(err);
  }
}

async function getAllUsers(req, res, next) {
  try {
    const status = sanitizeString(req.query.status, 20);
    const search = sanitizeString(req.query.search, 100).toLowerCase();

    const query = {};
    if (["active", "banned"].includes(status)) {
      query.status = status;
    }

    const [users, bookingAgg] = await Promise.all([
      User.find(query).select("-password").sort({ createdAt: -1 }),
      Booking.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        {
          $group: {
            _id: "$user",
            bookingsCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
          }
        }
      ])
    ]);

    const statsMap = new Map(bookingAgg.map((row) => [row._id.toString(), row]));

    let list = users.map((u) => {
      const safe = u.toSafeObject();
      const agg = statsMap.get(safe.id) || { bookingsCount: 0, totalSpent: 0 };
      return {
        ...safe,
        bookingsCount: agg.bookingsCount,
        totalSpent: agg.totalSpent
      };
    });

    if (search) {
      list = list.filter(
        (u) => u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search)
      );
    }

    res.json({ count: list.length, users: list });
  } catch (err) {
    next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const status = sanitizeString(req.body.status, 20);
    if (!["active", "banned"].includes(status)) {
      return res.status(400).json({ message: 'Status must be "active" or "banned".' });
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot change your own account status." });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).select("-password");

    if (!user) return res.status(404).json({ message: "User not found." });

    res.json({
      message: `${user.name} is now ${status}.`,
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

async function getOffers(req, res, next) {
  try {
    const offers = await Offer.find().sort({ createdAt: -1 });
    res.json({ count: offers.length, offers });
  } catch (err) {
    next(err);
  }
}

async function createOffer(req, res, next) {
  try {
    const title = sanitizeString(req.body.title, 100);
    const code = sanitizeString(req.body.code, 30).toUpperCase();
    const discountType = req.body.discountType === "flat" ? "flat" : "percent";
    const discountValue = Number(req.body.discountValue);
    const minAmount = Math.max(0, Number(req.body.minAmount || 0));
    const expiryDate = new Date(req.body.expiryDate);

    if (!title || !code) {
      return res.status(400).json({ message: "Offer title and promo code are required." });
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      return res.status(400).json({ message: "Discount value must be a positive number." });
    }
    if (discountType === "percent" && discountValue > 90) {
      return res.status(400).json({ message: "Percentage discount cannot exceed 90%." });
    }
    if (Number.isNaN(expiryDate.getTime())) {
      return res.status(400).json({ message: "Valid expiry date is required." });
    }

    const offer = await Offer.create({
      title,
      code,
      discountType,
      discountValue,
      minAmount,
      expiryDate,
      status: "active"
    });

    res.status(201).json({ message: `Offer "${code}" created!`, offer });
  } catch (err) {
    next(err);
  }
}

async function toggleOfferStatus(req, res, next) {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ message: "Offer not found." });

    offer.status = offer.status === "active" ? "paused" : "active";
    await offer.save();

    res.json({ message: `Offer "${offer.code}" is now ${offer.status}.`, offer });
  } catch (err) {
    next(err);
  }
}

async function deleteOffer(req, res, next) {
  try {
    const deleted = await Offer.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Offer not found." });
    res.json({ message: `Offer "${deleted.code}" deleted.` });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminOverview,
  getAllBookings,
  updateBookingStatus,
  getAllUsers,
  updateUserStatus,
  getOffers,
  createOffer,
  toggleOfferStatus,
  deleteOffer
};
