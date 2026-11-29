/* ============================================================
   CineVerse — Movies Discovery, Search & Pagination Page
   ============================================================ */

(function () {
  const state = {
    category: "popular",
    query: "",
    genre: "",
    sortBy: "popularity.desc",
    year: "",
    page: 1,
    totalPages: 1
  };

  let activeController = null;

  function readUrlParams() {
    const params = new URLSearchParams(window.location.search);
    state.query = (params.get("query") || "").trim();
    const rawCat = params.get("category") || "popular";
    state.category = rawCat === "now-playing" ? "now-showing" : rawCat;
    state.genre = params.get("genre") || "";
    state.sortBy = params.get("sort") || "popularity.desc";
    state.year = params.get("year") || "";
    state.page = Math.max(1, parseInt(params.get("page") || "1", 10) || 1);
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.query) {
      params.set("query", state.query);
    } else if (state.genre || state.year || state.sortBy !== "popularity.desc") {
      if (state.genre) params.set("genre", state.genre);
      if (state.sortBy) params.set("sort", state.sortBy);
      if (state.year) params.set("year", state.year);
    } else {
      params.set("category", state.category);
    }
    if (state.page > 1) params.set("page", String(state.page));
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, "", newUrl);
  }

  function updateHeading() {
    const heading = document.getElementById("moviesPageTitle");
    const sub = document.getElementById("moviesPageSub");
    const genreSelect = document.getElementById("genreFilter");
    const genreName = genreSelect?.options[genreSelect.selectedIndex]?.text || "";

    if (state.query) {
      heading.textContent = `Search Results for "${state.query}"`;
      sub.textContent = "Searching the complete TMDB movie catalogue.";
    } else if (state.genre) {
      heading.textContent = `${genreName || "Genre"} Movies`;
      sub.textContent = "Filtered via TMDB Discover.";
    } else {
      const labels = {
        "now-showing": ["Now Showing in Theatres", "Currently released in theatres with available CineVerse demo showtimes."],
        popular: ["Popular Movies", "Movie discovery — most popular titles right now on TMDB."],
        trending: ["Trending This Week", "Movie discovery — titles gaining momentum worldwide."],
        upcoming: ["Upcoming Releases", "Coming soon to theatres — booking opens once released."],
        "top-rated": ["Top Rated Movies", "Movie discovery — highest-rated films of all time."]
      };
      const [t, s] = labels[state.category] || labels.popular;
      heading.textContent = t;
      sub.textContent = s;
    }
  }

  async function loadGenres() {
    const select = document.getElementById("genreFilter");
    if (!select) return;
    try {
      const data = await CineAPI.apiRequest("/api/movies/genres");
      const genres = data.genres || [];
      select.innerHTML =
        `<option value="">All Genres</option>` +
        genres
          .map((g) => `<option value="${g.id}" ${String(g.id) === state.genre ? "selected" : ""}>${CineAPI.escapeHtml(g.name)}</option>`)
          .join("");
    } catch {
      // keep default option if TMDB is unconfigured
    }
  }

  function buildEndpoint() {
    if (state.query) {
      const params = new URLSearchParams({ query: state.query, page: String(state.page) });
      if (state.year) params.set("year", state.year);
      return `/api/movies/search?${params.toString()}`;
    }
    if (state.genre || state.year || state.sortBy !== "popularity.desc") {
      const params = new URLSearchParams({
        page: String(state.page),
        sort_by: state.sortBy
      });
      if (state.genre) params.set("genre", state.genre);
      if (state.year) params.set("year", state.year);
      return `/api/movies/discover?${params.toString()}`;
    }
    const allowed = new Set(["now-showing", "popular", "upcoming", "top-rated", "trending"]);
    const cat = allowed.has(state.category) ? state.category : "popular";
    if (cat === "now-showing") {
      return `/api/movies/now-showing?page=${state.page}&refresh=1`;
    }
    return `/api/movies/${cat}?page=${state.page}`;
  }

  async function fetchAndRender() {
    const grid = document.getElementById("moviesGrid");
    const pagination = document.getElementById("moviesPagination");
    const countEl = document.getElementById("resultsCount");
    const noticeEl = document.getElementById("tmdbNoticeSlot");

    if (!grid) return;
    syncUrl();
    updateHeading();

    if (activeController) activeController.abort();
    activeController = new AbortController();

    grid.classList.add("movies-grid");
    CineUI.renderSkeletonCards(grid, 10);
    if (pagination) pagination.innerHTML = "";
    if (noticeEl) noticeEl.innerHTML = "";

    try {
      const data = await CineAPI.apiRequest(buildEndpoint(), { signal: activeController.signal });
      const results = data.results || [];
      state.totalPages = data.totalPages || 1;

      if (countEl) {
        countEl.textContent = `${Number(data.totalResults || results.length).toLocaleString()} movie${data.totalResults === 1 ? "" : "s"} found`;
      }

      if (results.length === 0) {
        grid.classList.remove("movies-grid");
        CineAPI.renderStateBox(grid, {
          icon: "🔍",
          title: "No Matching Movies Found",
          desc: "Try adjusting your search keywords, genre, or release year filter.",
          actionHtml: `<button type="button" class="btn btn-primary" id="resetMoviesFiltersBtn">Reset Filters</button>`
        });
        document.getElementById("resetMoviesFiltersBtn")?.addEventListener("click", resetFilters);
        return;
      }

      grid.classList.add("movies-grid");
      grid.innerHTML = "";
      results.forEach((m) => grid.appendChild(CineUI.buildMovieCard(m)));

      renderPagination(pagination);
    } catch (err) {
      if (err.name === "AbortError") return;
      grid.classList.remove("movies-grid");
      grid.innerHTML = "";
      if (countEl) countEl.textContent = "";
      if (err.code === "TMDB_NOT_CONFIGURED") {
        CineAPI.renderTmdbNotice(noticeEl, err.message);
      } else {
        CineAPI.renderStateBox(grid, {
          icon: "⚠️",
          title: "Could Not Load Movies",
          desc: err.message,
          actionHtml: `<button type="button" class="btn btn-primary" id="retryMoviesBtn">Try Again</button>`
        });
        document.getElementById("retryMoviesBtn")?.addEventListener("click", fetchAndRender);
      }
    }
  }

  function renderPagination(container) {
    if (!container || state.totalPages <= 1) return;
    container.innerHTML = `
      <button type="button" class="btn btn-outline btn-sm" id="prevPageBtn" ${state.page <= 1 ? "disabled" : ""}>← Previous</button>
      <span class="page-info">Page <strong>${state.page}</strong> of ${state.totalPages}</span>
      <button type="button" class="btn btn-outline btn-sm" id="nextPageBtn" ${state.page >= state.totalPages ? "disabled" : ""}>Next →</button>
    `;
    document.getElementById("prevPageBtn")?.addEventListener("click", () => {
      if (state.page > 1) {
        state.page -= 1;
        fetchAndRender();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    document.getElementById("nextPageBtn")?.addEventListener("click", () => {
      if (state.page < state.totalPages) {
        state.page += 1;
        fetchAndRender();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  function syncControlsFromState() {
    const searchInput = document.getElementById("moviesSearchInput");
    const sortFilter = document.getElementById("sortFilter");
    const yearFilter = document.getElementById("yearFilter");
    if (searchInput) searchInput.value = state.query;
    if (sortFilter) sortFilter.value = state.sortBy;
    if (yearFilter) yearFilter.value = state.year;

    document.querySelectorAll(".category-tabs .tab-btn").forEach((btn) => {
      const isActive = !state.query && !state.genre && btn.dataset.category === state.category;
      btn.classList.toggle("active", isActive);
    });
  }

  function resetFilters() {
    state.query = "";
    state.genre = "";
    state.sortBy = "popularity.desc";
    state.year = "";
    state.category = "now-showing";
    state.page = 1;
    const genreFilter = document.getElementById("genreFilter");
    if (genreFilter) genreFilter.value = "";
    syncControlsFromState();
    fetchAndRender();
  }

  async function initMoviesPage() {
    await CineAuth.initAuth();
    readUrlParams();
    await loadGenres();
    syncControlsFromState();

    // Category tabs
    document.querySelectorAll(".category-tabs .tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.category;
        state.query = "";
        state.genre = "";
        state.year = "";
        state.sortBy = "popularity.desc";
        state.page = 1;
        const genreFilter = document.getElementById("genreFilter");
        if (genreFilter) genreFilter.value = "";
        syncControlsFromState();
        fetchAndRender();
      });
    });

    // Debounced page search input
    const searchInput = document.getElementById("moviesSearchInput");
    if (searchInput) {
      const debouncedSearch = CineAPI.debounce(() => {
        state.query = searchInput.value.trim();
        state.page = 1;
        syncControlsFromState();
        fetchAndRender();
      }, 350);
      searchInput.addEventListener("input", debouncedSearch);
    }

    document.getElementById("genreFilter")?.addEventListener("change", (e) => {
      state.genre = e.target.value;
      state.query = "";
      state.page = 1;
      syncControlsFromState();
      fetchAndRender();
    });

    document.getElementById("sortFilter")?.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      state.query = "";
      state.page = 1;
      syncControlsFromState();
      fetchAndRender();
    });

    document.getElementById("yearFilter")?.addEventListener("change", (e) => {
      state.year = e.target.value.trim();
      state.page = 1;
      fetchAndRender();
    });

    document.getElementById("clearFiltersBtn")?.addEventListener("click", resetFilters);

    fetchAndRender();

    // Auto-refresh Now Showing periodically while visible so expired movies drop off
    setInterval(() => {
      if (document.visibilityState === "visible" && state.category === "now-showing" && !state.query && !state.genre) {
        fetchAndRender();
      }
    }, 150000);
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "movies") {
      initMoviesPage();
    }
  });
})();
