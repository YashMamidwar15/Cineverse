const User = require("../models/User");
const Booking = require("../models/Booking");
const Favourite = require("../models/Favourite");
const { isValidEmail, sanitizeString } = require("../utils/validators");

async function getProfile(req, res, next) {
  try {
    const [bookings, favouritesCount] = await Promise.all([
      Booking.find({ user: req.user._id }).select("status totalAmount seats date"),
      Favourite.countDocuments({ user: req.user._id })
    ]);

    const activeBookings = bookings.filter((b) => b.status !== "cancelled");
    const totalSpent = activeBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalTickets = activeBookings.reduce((sum, b) => sum + (b.seats?.length || 0), 0);

    res.json({
      user: req.user.toSafeObject(),
      stats: {
        totalBookings: bookings.length,
        activeBookings: activeBookings.length,
        totalTickets,
        totalSpent,
        favouritesCount
      }
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const name = sanitizeString(req.body.name, 80);
    const email = sanitizeString(req.body.email, 120).toLowerCase();
    const city = sanitizeString(req.body.city, 60);
    const phone = sanitizeString(req.body.phone, 30);

    if (name && name.length < 2) {
      return res.status(400).json({ message: "Name must be at least 2 characters." });
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    if (email && email !== user.email) {
      const conflict = await User.findOne({ email, _id: { $ne: user._id } });
      if (conflict) {
        return res.status(409).json({ message: "That email address is already in use." });
      }
      user.email = email;
    }

    if (name) user.name = name;
    if (city) user.city = city;
    if (req.body.phone !== undefined) user.phone = phone;

    await user.save();

    res.json({
      message: "Profile updated successfully!",
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

async function updatePassword(req, res, next) {
  try {
    const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long." });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    const { matched } = await user.verifyPassword(currentPassword);
    if (!matched) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: "Password updated successfully!" });
  } catch (err) {
    next(err);
  }
}

async function updatePreferences(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    user.preferences = {
      emailNotifications:
        typeof req.body.emailNotifications === "boolean"
          ? req.body.emailNotifications
          : user.preferences?.emailNotifications ?? true,
      newReleaseAlerts:
        typeof req.body.newReleaseAlerts === "boolean"
          ? req.body.newReleaseAlerts
          : user.preferences?.newReleaseAlerts ?? true,
      promoOffers:
        typeof req.body.promoOffers === "boolean"
          ? req.body.promoOffers
          : user.preferences?.promoOffers ?? false
    };

    await user.save();

    res.json({
      message: "Preferences saved!",
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  updatePassword,
  updatePreferences
};
