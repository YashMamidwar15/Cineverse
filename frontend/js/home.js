/* ============================================================
   CineVerse — Homepage Controller
   Separates Now Showing (theatrically bookable via /api/movies/now-showing)
   from Movie Discovery (Popular Hero, Trending, Upcoming, Top Rated, Genres).
   Automatically refreshes Now Showing periodically and on tab visibility.
   ============================================================ */

(function () {
  const NOW_SHOWING_REFRESH_MS = 150000; // 2.5 minutes

  function renderHero(movie) {
    const heroEl = document.getElementById("homeHero");
    if (!heroEl || !movie) return;

    const backdrop = CineAPI.getBackdropUrl(movie);
    heroEl.style.backgroundImage = `url('${backdrop}')`;

    const isFav = CineAuth.isFavourite(movie.id);
    const isBookable = movie.isBookable === true && movie.bookingStatus === "now_showing";
    const isUpcoming = !isBookable && movie.bookingStatus === "upcoming";

    const badgeLabel = isBookable
      ? "Now Showing in Theatres"
      : isUpcoming
        ? "Coming Soon · Featured Discovery"
        : "Featured Popular Release";

    const primaryAction = isBookable
      ? `<a class="btn btn-primary btn-lg" href="/pages/booking.html?id=${movie.id}">Book Tickets</a>
         <a class="btn btn-brand btn-lg" href="/pages/movie-details.html?id=${movie.id}">View Details</a>`
      : `<a class="btn btn-primary btn-lg" href="/pages/movie-details.html?id=${movie.id}">${isUpcoming ? "Coming Soon · View Details" : "View Details"}</a>`;

    heroEl.innerHTML = `
      <div class="container">
        <div class="hero-content">
          <span class="hero-badge">${badgeLabel}</span>
          <h1 class="hero-title">${CineAPI.escapeHtml(movie.title)}</h1>
          <div class="hero-meta">
            <span class="rating-pill">★ ${movie.voteAverage || "N/A"}</span>
            <span>${CineAPI.escapeHtml(CineAPI.formatDate(movie.releaseDate))}</span>
            <span>${CineAPI.escapeHtml((movie.originalLanguage || "en").toUpperCase())}</span>
          </div>
          <p class="hero-overview">${CineAPI.escapeHtml(movie.overview)}</p>
          <div class="hero-actions">
            ${primaryAction}
            <button type="button" class="btn btn-outline btn-lg" id="heroFavBtn">
              ${isFav ? "♥ In Favourites" : "♡ Add to Favourites"}
            </button>
          </div>
        </div>
      </div>
    `;

    const favBtn = document.getElementById("heroFavBtn");
    if (favBtn) {
      favBtn.addEventListener("click", async () => {
        const result = await CineFavourites.toggleFavourite(movie, favBtn);
        if (typeof result === "boolean") {
          favBtn.textContent = result ? "♥ In Favourites" : "♡ Add to Favourites";
        }
      });
    }
  }

  function renderFallbackHero(reason) {
    const heroEl = document.getElementById("homeHero");
    if (!heroEl) return;
    heroEl.style.backgroundImage = `url('${CineAPI.BACKDROP_FALLBACK}')`;
    heroEl.innerHTML = `
      <div class="container">
        <div class="hero-content">
          <span class="hero-badge">CineVerse Cinema Platform</span>
          <h1 class="hero-title">Discover Films &amp; Book Now Showing</h1>
          <p class="hero-overview">
            Explore movies via TMDB, save favourites to your account, and reserve auditorium seats exclusively for films currently showing in theatres.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="/pages/movies.html?category=now-showing">Now Showing</a>
            <a class="btn btn-outline btn-lg" href="/pages/movies.html?category=popular">Discover Movies</a>
          </div>
          ${reason ? `<p style="margin-top:16px;font-size:0.84rem;color:var(--cream);">${CineAPI.escapeHtml(reason)}</p>` : ""}
        </div>
      </div>
    `;
  }

  function renderRail(containerId, movies, emptyMsg = "No titles were returned for this section.") {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    if (!movies || movies.length === 0) {
      el.classList.remove("movies-rail");
      CineAPI.renderStateBox(el, {
        icon: "🎬",
        title: "No Movies Available",
        desc: emptyMsg
      });
      return;
    }
    el.classList.add("movies-rail");
    movies.slice(0, 12).forEach((m) => el.appendChild(CineUI.buildMovieCard(m)));
  }

  function renderGenres(genres) {
    const container = document.getElementById("homeGenres");
    if (!container) return;
    if (!genres || genres.length === 0) {
      container.innerHTML = `<p style="color:var(--lavender);font-size:0.9rem;">Genres will appear once TMDB API credentials are configured.</p>`;
      return;
    }
    container.innerHTML = genres
      .slice(0, 14)
      .map(
        (g) =>
          `<a class="genre-pill" href="/pages/movies.html?genre=${g.id}">${CineAPI.escapeHtml(g.name)}</a>`
      )
      .join("");
  }

  async function refreshNowShowingRail({ silent = true } = {}) {
    try {
      const data = await CineAPI.apiRequest("/api/movies/now-showing?page=1&refresh=1");
      renderRail(
        "nowPlayingRail",
        data.results,
        "No movies are currently eligible for theatrical booking."
      );
    } catch (err) {
      if (!silent) {
        CineAPI.renderStateBox(document.getElementById("nowPlayingRail"), {
          icon: "⚠️",
          title: "Failed to load Now Showing",
          desc: err.message
        });
      }
    }
  }

  async function initHomePage() {
    await CineAuth.initAuth();

    const sections = ["nowPlayingRail", "trendingRail", "upcomingRail", "topRatedRail"];
    sections.forEach((id) => CineUI.renderSkeletonCards(document.getElementById(id), 6));

    const noticeSlot = document.getElementById("tmdbNoticeSlot");

    const [popularRes, nowShowingRes, trendingRes, upcomingRes, topRatedRes, genresRes] =
      await Promise.allSettled([
        CineAPI.apiRequest("/api/movies/popular?page=1"),
        CineAPI.apiRequest("/api/movies/now-showing?page=1&refresh=1"),
        CineAPI.apiRequest("/api/movies/trending?page=1"),
        CineAPI.apiRequest("/api/movies/upcoming?page=1"),
        CineAPI.apiRequest("/api/movies/top-rated?page=1"),
        CineAPI.apiRequest("/api/movies/genres")
      ]);

    const tmdbNotConfigured = [popularRes, nowShowingRes, trendingRes, upcomingRes, topRatedRes].some(
      (r) => r.status === "rejected" && r.reason?.code === "TMDB_NOT_CONFIGURED"
    );

    if (tmdbNotConfigured) {
      renderFallbackHero("Waiting for TMDB API key in .env to load live movies.");
      CineAPI.renderTmdbNotice(noticeSlot);
      sections.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.remove("movies-rail");
          el.innerHTML = `<p style="color:var(--lavender);font-size:0.9rem;">Configure your TMDB credentials in <code>.env</code> and refresh to populate this section.</p>`;
        }
      });
      renderGenres([]);
      return;
    }

    if (popularRes.status === "fulfilled" && popularRes.value.results?.length > 0) {
      renderHero(popularRes.value.results[0]);
    } else {
      renderFallbackHero(popularRes.status === "rejected" ? popularRes.reason.message : "");
    }

    if (nowShowingRes.status === "fulfilled") {
      renderRail(
        "nowPlayingRail",
        nowShowingRes.value.results,
        "No movies are currently eligible for theatrical booking."
      );
    } else {
      CineAPI.renderStateBox(document.getElementById("nowPlayingRail"), {
        icon: "⚠️",
        title: "Failed to load Now Showing",
        desc: nowShowingRes.reason?.message || "Please try again."
      });
    }

    if (trendingRes.status === "fulfilled") {
      renderRail("trendingRail", trendingRes.value.results);
    } else {
      CineAPI.renderStateBox(document.getElementById("trendingRail"), {
        icon: "⚠️",
        title: "Failed to load Trending Movies",
        desc: trendingRes.reason?.message || "Please try again."
      });
    }

    if (upcomingRes.status === "fulfilled") {
      renderRail("upcomingRail", upcomingRes.value.results);
    } else {
      CineAPI.renderStateBox(document.getElementById("upcomingRail"), {
        icon: "⚠️",
        title: "Failed to load Upcoming Movies",
        desc: upcomingRes.reason?.message || "Please try again."
      });
    }

    if (topRatedRes.status === "fulfilled") {
      renderRail("topRatedRail", topRatedRes.value.results);
    } else {
      CineAPI.renderStateBox(document.getElementById("topRatedRail"), {
        icon: "⚠️",
        title: "Failed to load Top Rated Movies",
        desc: topRatedRes.reason?.message || "Please try again."
      });
    }

    if (genresRes.status === "fulfilled") {
      renderGenres(genresRes.value.genres);
    } else {
      renderGenres([]);
    }

    // Periodic refresh of theatrical Now Showing availability while tab is active
    setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshNowShowingRail({ silent: true });
      }
    }, NOW_SHOWING_REFRESH_MS);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refreshNowShowingRail({ silent: true });
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "home") {
      initHomePage();
    }
  });
})();
