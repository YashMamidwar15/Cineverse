const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_COOKIE_NAME = "cineverse_token";

function getJwtSecret() {
  return process.env.JWT_SECRET || "cineverse_fallback_dev_secret_change_me";
}

function signToken(userId, role) {
  return jwt.sign({ id: userId, role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

function isSecureCookieEnv() {
  return process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
}

function setAuthCookie(res, token) {
  res.cookie(JWT_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function clearAuthCookie(res) {
  res.clearCookie(JWT_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/"
  });
}

function extractToken(req) {
  if (req.cookies && req.cookies[JWT_COOKIE_NAME]) {
    return req.cookies[JWT_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication required. Please sign in." });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      return res.status(401).json({ message: "Session expired or invalid. Please sign in again." });
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User account no longer exists." });
    }
    if (user.status === "banned") {
      clearAuthCookie(res);
      return res.status(403).json({ message: "Your account has been suspended. Contact support." });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required." });
  }
  next();
}

module.exports = {
  JWT_COOKIE_NAME,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  protect,
  requireAdmin
};
