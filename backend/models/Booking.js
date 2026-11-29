const mongoose = require("mongoose");

const seatDetailSchema = new mongoose.Schema(
  {
    seat: { type: String, required: true },
    tier: { type: String, required: true },
    price: { type: Number, required: true }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    movieId: {
      type: Number,
      required: true,
      index: true
    },
    movieTitle: {
      type: String,
      required: true,
      trim: true
    },
    moviePoster: {
      type: String,
      default: null
    },
    cinemaId: {
      type: String,
      required: true
    },
    cinemaName: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    screen: {
      type: String,
      required: true
    },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."]
    },
    showtime: {
      type: String,
      required: true
    },
    seats: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 10,
        message: "You must select between 1 and 10 seats."
      }
    },
    seatDetails: {
      type: [seatDetailSchema],
      default: []
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    convenienceFee: {
      type: Number,
      default: 0,
      min: 0
    },
    discount: {
      type: Number,
      default: 0,
      min: 0
    },
    promoCode: {
      type: String,
      default: null
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: ["confirmed", "pending", "cancelled"],
      default: "confirmed"
    },
    // Database-level seat lock flag: cleared to false when booking is cancelled
    isActiveSeatHold: {
      type: Boolean,
      default: true
    },
    isDemoBooking: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Compound multikey unique index prevents double-booking the same seat for the same showtime
bookingSchema.index(
  { movieId: 1, cinemaId: 1, date: 1, showtime: 1, seats: 1 },
  {
    unique: true,
    partialFilterExpression: { isActiveSeatHold: true },
    name: "unique_active_seat_per_showtime"
  }
);

module.exports = mongoose.model("Booking", bookingSchema);
