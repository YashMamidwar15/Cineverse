const User = require("../models/User");
const { signToken, setAuthCookie, clearAuthCookie } = require("../middleware/authMiddleware");
const { isValidEmail, sanitizeString } = require("../utils/validators");

async function register(req, res, next) {
  try {
    const name = sanitizeString(req.body.name, 80);
    const email = sanitizeString(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const city = sanitizeString(req.body.city, 60) || "Mumbai";
    const phone = sanitizeString(req.body.phone, 30);

    if (!name || name.length < 2) {
      return res.status(400).json({ message: "Please enter your full name (at least 2 characters)." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
    }

    const user = new User({
      name,
      email,
      password,
      city,
      phone,
      role: "user"
    });
    await user.save();

    const token = signToken(user._id.toString(), user.role);
    setAuthCookie(res, token);

    res.status(201).json({
      message: "Registration successful!",
      token,
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = sanitizeString(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ message: "Valid email and password are required." });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    if (user.status === "banned") {
      return res.status(403).json({ message: "Your account has been suspended. Please contact support." });
    }

    const { matched, needsRehash } = await user.verifyPassword(password);
    if (!matched) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    // Upgrade legacy plaintext passwords from older CineVerse DBs to bcrypt seamlessly
    if (needsRehash) {
      user.password = password;
      await user.save();
    }

    const token = signToken(user._id.toString(), user.role);
    setAuthCookie(res, token);

    res.json({
      message: "Login successful!",
      token,
      user: user.toSafeObject()
    });
  } catch (err) {
    next(err);
  }
}

function logout(req, res) {
  clearAuthCookie(res);
  res.json({ message: "Signed out successfully." });
}

function getMe(req, res) {
  res.json({ user: req.user.toSafeObject() });
}

module.exports = { register, login, logout, getMe };
