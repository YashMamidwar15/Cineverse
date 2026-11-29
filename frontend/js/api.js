/* ============================================================
   CineVerse — Core API & Utility Helpers
   ============================================================ */

(function () {
  const POSTER_FALLBACK = "/assets/images/poster-fallback.svg";
  const BACKDROP_FALLBACK = "/assets/images/backdrop-fallback.svg";

  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function debounce(fn, wait = 300) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  async function apiRequest(endpoint, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const config = {
      method,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      },
      ...(options.signal ? { signal: options.signal } : {})
    };

    if (options.body !== undefined) {
      config.body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
    }

    const maxTries = method === "GET" ? 2 : 1;
    let res;
    let data = null;

    for (let attempt = 0; attempt < maxTries; attempt++) {
      res = await fetch(endpoint, config);
      data = null;
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        try {
          data = await res.json();
        } catch {
          data = null;
        }
      }

      if (res.ok) return data;

      // Retry once transparently on transient upstream 502/504 for GET requests
      if (attempt + 1 < maxTries && (res.status === 502 || res.status === 504)) {
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }

      const err = new Error(data?.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = data?.error || "REQUEST_ERROR";
      err.data = data;
      throw err;
    }

    return data;
  }

  function getPosterUrl(movie) {
    return movie?.posterUrl || movie?.moviePosterUrl || POSTER_FALLBACK;
  }

  function getBackdropUrl(movie) {
    return movie?.backdropUrl || BACKDROP_FALLBACK;
  }

  function formatRuntime(minutes) {
    if (!minutes || !Number.isFinite(Number(minutes))) return "N/A";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  function formatDate(dateStr) {
    if (!dateStr) return "TBA";
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      }
    }
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function formatCurrency(amount) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  }

  function ensureToastContainer() {
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = "info") {
    const container = ensureToastContainer();
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  function renderTmdbNotice(container, message) {
    if (!container) return;
    container.innerHTML = `
      <div class="config-banner" role="alert">
        <div>
          <h3>TMDB API Credentials Required</h3>
          <p>
            ${escapeHtml(message || "Add your TMDB credentials to load live movies, posters, trailers, and search results.")}
            Open <code>.env</code> in the project root, set <code>TMDB_READ_ACCESS_TOKEN</code> or <code>TMDB_API_KEY</code>, and restart the server with <code>npm start</code>.
          </p>
        </div>
      </div>
    `;
  }

  function renderStateBox(container, { icon = "🎬", title, desc, actionHtml = "" }) {
    if (!container) return;
    container.innerHTML = `
      <div class="state-box">
        <div class="state-icon">${icon}</div>
        <h3 class="state-title">${escapeHtml(title)}</h3>
        <p class="state-desc">${escapeHtml(desc)}</p>
        ${actionHtml}
      </div>
    `;
  }

  window.CineAPI = {
    POSTER_FALLBACK,
    BACKDROP_FALLBACK,
    escapeHtml,
    debounce,
    apiRequest,
    getPosterUrl,
    getBackdropUrl,
    formatRuntime,
    formatDate,
    formatCurrency,
    showToast,
    renderTmdbNotice,
    renderStateBox
  };
})();
