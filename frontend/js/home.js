/* ============================================================
   CineVerse — Homepage Controller
   Loads Popular (Hero), Trending, Now Showing, Upcoming,
   Top Rated, and Popular Genres from backend TMDB endpoints.
   ============================================================ */

(function () {
  function renderHero(movie) {
    const heroEl = document.getElementById("homeHero");
    if (!heroEl || !movie) return;

    const backdrop = CineAPI.getBackdropUrl(movie);
    heroEl.style.backgroundImage = `url('${backdrop}')`;

    const isFav = CineAuth.isFavourite(movie.id);
    heroEl.innerHTML = `
      <div class="container">
        <div class="hero-content">
          <span class="hero-badge">Featured Popular Release</span>
          <h1 class="hero-title">${CineAPI.escapeHtml(movie.title)}</h1>
          <div class="hero-meta">
            <span class="rating-pill">★ ${movie.voteAverage || "N/A"}</span>
            <span>${CineAPI.escapeHtml(CineAPI.formatDate(movie.releaseDate))}</span>
            <span>${CineAPI.escapeHtml((movie.originalLanguage || "en").toUpperCase())}</span>
          </div>
          <p class="hero-overview">${CineAPI.escapeHtml(movie.overview)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="/pages/booking.html?id=${movie.id}">Book Tickets</a>
            <a class="btn btn-brand btn-lg" href="/pages/movie-details.html?id=${movie.id}">View Details</a>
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
          <h1 class="hero-title">Discover Films &amp; Reserve Your Seats</h1>
          <p class="hero-overview">
            Explore real-time movie catalogues, trailers, cast, and ratings via TMDB, save favourites to your account, and reserve auditorium seats with live double-booking prevention.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="/pages/movies.html">Browse Movies</a>
            <a class="btn btn-outline btn-lg" href="/pages/booking.html">Book Tickets</a>
          </div>
          ${reason ? `<p style="margin-top:16px;font-size:0.84rem;color:var(--cream);">${CineAPI.escapeHtml(reason)}</p>` : ""}
        </div>
      </div>
    `;
  }

  function renderRail(containerId, movies) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    if (!movies || movies.length === 0) {
      el.classList.remove("movies-rail");
      CineAPI.renderStateBox(el, {
        icon: "🎬",
        title: "No Movies Available",
        desc: "No titles were returned for this section."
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

  async function initHomePage() {
    await CineAuth.initAuth();

    const sections = ["trendingRail", "nowPlayingRail", "upcomingRail", "topRatedRail"];
    sections.forEach((id) => CineUI.renderSkeletonCards(document.getElementById(id), 6));

    const noticeSlot = document.getElementById("tmdbNoticeSlot");

    const [popularRes, trendingRes, nowPlayingRes, upcomingRes, topRatedRes, genresRes] =
      await Promise.allSettled([
        CineAPI.apiRequest("/api/movies/popular?page=1"),
        CineAPI.apiRequest("/api/movies/trending?page=1"),
        CineAPI.apiRequest("/api/movies/now-playing?page=1"),
        CineAPI.apiRequest("/api/movies/upcoming?page=1"),
        CineAPI.apiRequest("/api/movies/top-rated?page=1"),
        CineAPI.apiRequest("/api/movies/genres")
      ]);

    const tmdbNotConfigured = [popularRes, trendingRes, nowPlayingRes, upcomingRes, topRatedRes].some(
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

    if (trendingRes.status === "fulfilled") {
      renderRail("trendingRail", trendingRes.value.results);
    } else {
      CineAPI.renderStateBox(document.getElementById("trendingRail"), {
        icon: "⚠️",
        title: "Failed to load Trending Movies",
        desc: trendingRes.reason?.message || "Please try again."
      });
    }

    if (nowPlayingRes.status === "fulfilled") {
      renderRail("nowPlayingRail", nowPlayingRes.value.results);
    } else {
      CineAPI.renderStateBox(document.getElementById("nowPlayingRail"), {
        icon: "⚠️",
        title: "Failed to load Now Showing",
        desc: nowPlayingRes.reason?.message || "Please try again."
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
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "home") {
      initHomePage();
    }
  });
})();
