// ============================================================
//  CineVerse — auth.js
//  Shared authentication utilities across all pages.
// ============================================================

const AUTH_KEY = "cineverse_user";
const API_BASE = "http://localhost:5000";

// ── Get / Set / Clear session ────────────────────────────────

function getUser() {
  try {
    const data = localStorage.getItem(AUTH_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

function setUser(user) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

function clearUser() {
  localStorage.removeItem(AUTH_KEY);
}

// ── Auth guards ───────────────────────────────────────────────

function requireAuth(redirectTo = "index.html") {
  const user = getUser();
  if (!user) {
    window.location.href = redirectTo + "?auth=required";
    return null;
  }
  return user;
}

function requireAdmin(redirectTo = "index.html") {
  const user = getUser();
  if (!user) {
    window.location.href = redirectTo + "?auth=required";
    return null;
  }
  if (user.role !== "admin") {
    window.location.href = redirectTo + "?auth=denied";
    return null;
  }
  return user;
}

// ── Logout ────────────────────────────────────────────────────

function authLogout(redirectTo = "index.html") {
  clearUser();
  window.location.href = redirectTo;
}

// ── Page transition ────────────────────────────────────────────

function navigateTo(url) {
  document.body.style.opacity = "0";
  document.body.style.transition = "opacity 0.25s ease";
  setTimeout(() => { window.location.href = url; }, 250);
}

// Fade in on page load
document.addEventListener("DOMContentLoaded", () => {
  document.body.style.opacity = "0";
  requestAnimationFrame(() => {
    document.body.style.transition = "opacity 0.35s ease";
    document.body.style.opacity = "1";
  });
});
