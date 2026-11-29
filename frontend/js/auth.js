/* ============================================================
   CineVerse — Client Authentication & Session Sync
   ============================================================ */

(function () {
  let currentUser = null;
  let favouriteIds = new Set();
  let authPromise = null;

  async function refreshAuth() {
    try {
      const data = await CineAPI.apiRequest("/api/auth/me");
      currentUser = data.user || null;
      if (currentUser) {
        await refreshFavouriteIds();
      } else {
        favouriteIds = new Set();
      }
    } catch {
      currentUser = null;
      favouriteIds = new Set();
    }
    return currentUser;
  }

  async function initAuth() {
    if (!authPromise) {
      authPromise = refreshAuth();
    }
    return authPromise;
  }

  async function refreshFavouriteIds() {
    if (!currentUser) {
      favouriteIds = new Set();
      return favouriteIds;
    }
    try {
      const data = await CineAPI.apiRequest("/api/favourites");
      favouriteIds = new Set((data.favourites || []).map((f) => Number(f.movieId)));
    } catch {
      favouriteIds = new Set();
    }
    return favouriteIds;
  }

  function getUser() {
    return currentUser;
  }

  function setUserState(user) {
    currentUser = user;
    authPromise = Promise.resolve(user);
  }

  function isFavourite(movieId) {
    return favouriteIds.has(Number(movieId));
  }

  function setFavouriteLocal(movieId, active) {
    if (active) favouriteIds.add(Number(movieId));
    else favouriteIds.delete(Number(movieId));
  }

  function getInitials(name) {
    if (!name) return "CV";
    return name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  async function requireLogin() {
    const user = await initAuth();
    if (!user) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/pages/login.html?next=${next}`;
      return null;
    }
    return user;
  }

  async function requireAdmin() {
    const user = await initAuth();
    if (!user) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/pages/login.html?next=${next}`;
      return null;
    }
    if (user.role !== "admin") {
      window.location.href = "/index.html?auth=denied";
      return null;
    }
    return user;
  }

  async function logout() {
    try {
      await CineAPI.apiRequest("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore network issues on logout
    }
    currentUser = null;
    favouriteIds = new Set();
    authPromise = Promise.resolve(null);
    CineAPI.showToast("Signed out successfully.", "success");
    setTimeout(() => {
      window.location.href = "/index.html";
    }, 350);
  }

  window.CineAuth = {
    initAuth,
    refreshAuth,
    refreshFavouriteIds,
    getUser,
    setUserState,
    isFavourite,
    setFavouriteLocal,
    getInitials,
    requireLogin,
    requireAdmin,
    logout
  };
})();
