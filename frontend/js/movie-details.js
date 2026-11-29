/* ============================================================
   CineVerse — Movie Details Page Controller
   Fetches details, credits, videos, similar, and recommendations
   dynamically from backend TMDB routes using ?id=<tmdbId>.
   ============================================================ */

(function () {
  function openTrailerModal(trailer, movieTitle) {
    const overlay = document.getElementById("trailerModal");
    const frame = document.getElementById("trailerFrame");
    const titleEl = document.getElementById("trailerModalTitle");
    if (!overlay || !frame || !trailer) return;

    titleEl.textContent = `${movieTitle} — ${trailer.name || "Official Trailer"}`;
    frame.src = trailer.embedUrl;
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeTrailerModal() {
    const overlay = document.getElementById("trailerModal");
    const frame = document.getElementById("trailerFrame");
    if (!overlay || !frame) return;
    frame.src = "";
    overlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  function renderCast(cast) {
    const container = document.getElementById("castRail");
    if (!container) return;
    if (!cast || cast.length === 0) {
      container.innerHTML = `<p style="color:var(--lavender);">Cast information is not available for this title.</p>`;
      return;
    }
    container.innerHTML = cast
      .map(
        (person) => `
          <div class="cast-card">
            <img
              class="cast-photo"
              src="${CineAPI.escapeHtml(person.profileUrl || CineAPI.POSTER_FALLBACK)}"
              alt="${CineAPI.escapeHtml(person.name)}"
              loading="lazy"
              onerror="this.onerror=null;this.src='${CineAPI.POSTER_FALLBACK}'"
            />
            <div class="cast-info">
              <div class="cast-name">${CineAPI.escapeHtml(person.name)}</div>
              <div class="cast-character">${CineAPI.escapeHtml(person.character || "Cast")}</div>
            </div>
          </div>
        `
      )
      .join("");
  }

  function renderMovieRail(containerId, movies, emptyMsg) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!movies || movies.length === 0) {
      container.classList.remove("movies-rail");
      container.innerHTML = `<p style="color:var(--lavender);font-size:0.9rem;">${CineAPI.escapeHtml(emptyMsg)}</p>`;
      return;
    }
    container.classList.add("movies-rail");
    container.innerHTML = "";
    movies.slice(0, 12).forEach((m) => container.appendChild(CineUI.buildMovieCard(m)));
  }

  async function initMovieDetailsPage() {
    await CineAuth.initAuth();

    const params = new URLSearchParams(window.location.search);
    const movieId = params.get("id");
    const heroEl = document.getElementById("detailsHero");
    const contentEl = document.getElementById("detailsSections");

    if (!movieId || !/^\d+$/.test(movieId)) {
      if (heroEl) heroEl.style.display = "none";
      CineAPI.renderStateBox(contentEl, {
        icon: "🎬",
        title: "No Movie Selected",
        desc: "Please choose a movie from the catalog to view its details.",
        actionHtml: `<a class="btn btn-primary" href="/pages/movies.html">Browse Movies</a>`
      });
      return;
    }

    // Wire trailer modal close events
    document.getElementById("closeTrailerBtn")?.addEventListener("click", closeTrailerModal);
    document.getElementById("trailerModal")?.addEventListener("click", (e) => {
      if (e.target.id === "trailerModal") closeTrailerModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeTrailerModal();
    });

    try {
      const [movieRes, creditsRes, videosRes, similarRes, recRes] = await Promise.allSettled([
        CineAPI.apiRequest(`/api/movies/${movieId}`),
        CineAPI.apiRequest(`/api/movies/${movieId}/credits`),
        CineAPI.apiRequest(`/api/movies/${movieId}/videos`),
        CineAPI.apiRequest(`/api/movies/${movieId}/similar`),
        CineAPI.apiRequest(`/api/movies/${movieId}/recommendations`)
      ]);

      if (movieRes.status === "rejected") {
        throw movieRes.reason;
      }

      const movie = movieRes.value;
      const credits = creditsRes.status === "fulfilled" ? creditsRes.value : { cast: [], directors: [], writers: [] };
      const videos = videosRes.status === "fulfilled" ? videosRes.value : { trailer: null, videos: [] };
      const similar = similarRes.status === "fulfilled" ? similarRes.value.results : [];
      const recommendations = recRes.status === "fulfilled" ? recRes.value.results : [];

      document.title = `${movie.title} — CineVerse`;

      const backdrop = CineAPI.getBackdropUrl(movie);
      const poster = CineAPI.getPosterUrl(movie);
      const directorNames = credits.directors?.map((d) => d.name).join(", ") || "Unavailable";
      const languages = movie.spokenLanguages?.join(", ") || (movie.originalLanguage || "en").toUpperCase();
      const isFav = CineAuth.isFavourite(movie.id);

      heroEl.style.backgroundImage = `url('${backdrop}')`;
      heroEl.innerHTML = `
        <div class="container">
          <div class="details-grid">
            <div>
              <img
                class="details-poster"
                src="${CineAPI.escapeHtml(poster)}"
                alt="${CineAPI.escapeHtml(movie.title)} poster"
                onerror="this.onerror=null;this.src='${CineAPI.POSTER_FALLBACK}'"
              />
            </div>

            <div>
              ${movie.tagline ? `<p class="details-tagline">"${CineAPI.escapeHtml(movie.tagline)}"</p>` : ""}
              <h1 class="details-title">${CineAPI.escapeHtml(movie.title)}</h1>

              <div class="details-meta-row">
                <span class="rating-pill">★ ${movie.voteAverage || "N/A"} (${Number(movie.voteCount || 0).toLocaleString()} votes)</span>
                <span>📅 ${CineAPI.escapeHtml(CineAPI.formatDate(movie.releaseDate))}</span>
                <span>⏱ ${CineAPI.escapeHtml(CineAPI.formatRuntime(movie.runtime))}</span>
                ${movie.status ? `<span class="badge badge-purple">${CineAPI.escapeHtml(movie.status)}</span>` : ""}
              </div>

              <div class="details-genres">
                ${(movie.genres || [])
                  .map((g) => `<a class="genre-pill" href="/pages/movies.html?genre=${g.id}">${CineAPI.escapeHtml(g.name)}</a>`)
                  .join("")}
              </div>

              <p class="details-overview">${CineAPI.escapeHtml(movie.overview)}</p>

              <div class="details-crew-summary">
                <div>
                  <div class="crew-item-label">Director</div>
                  <div class="crew-item-value">${CineAPI.escapeHtml(directorNames)}</div>
                </div>
                <div>
                  <div class="crew-item-label">Language</div>
                  <div class="crew-item-value">${CineAPI.escapeHtml(languages)}</div>
                </div>
                ${
                  movie.productionCompanies?.length
                    ? `<div>
                        <div class="crew-item-label">Studio</div>
                        <div class="crew-item-value">${CineAPI.escapeHtml(movie.productionCompanies.slice(0, 2).join(", "))}</div>
                      </div>`
                    : ""
                }
              </div>

              <div class="details-actions">
                <a class="btn btn-primary btn-lg" href="/pages/booking.html?id=${movie.id}">Book Tickets</a>
                <button type="button" class="btn btn-brand btn-lg" id="detailsFavBtn">
                  ${isFav ? "♥ Saved in Favourites" : "♡ Add to Favourites"}
                </button>
                <button type="button" class="btn btn-outline btn-lg" id="watchTrailerBtn" ${!videos.trailer ? "disabled" : ""}>
                  ${videos.trailer ? "▶ Watch Trailer" : "Trailer Unavailable"}
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      // Bind interactive buttons
      const favBtn = document.getElementById("detailsFavBtn");
      favBtn?.addEventListener("click", async () => {
        const res = await CineFavourites.toggleFavourite(movie, favBtn);
        if (typeof res === "boolean") {
          favBtn.textContent = res ? "♥ Saved in Favourites" : "♡ Add to Favourites";
        }
      });

      const trailerBtn = document.getElementById("watchTrailerBtn");
      if (trailerBtn && videos.trailer) {
        trailerBtn.addEventListener("click", () => openTrailerModal(videos.trailer, movie.title));
      }

      // Reveal sections and populate cast / similar / recommended
      if (contentEl) contentEl.style.display = "block";
      renderCast(credits.cast);
      renderMovieRail("similarRail", similar, "No similar movies listed for this title.");
      renderMovieRail("recommendedRail", recommendations, "No recommendations available yet.");
    } catch (err) {
      if (heroEl) heroEl.style.display = "none";
      if (contentEl) {
        contentEl.style.display = "block";
        if (err.code === "TMDB_NOT_CONFIGURED") {
          CineAPI.renderTmdbNotice(contentEl, err.message);
        } else {
          CineAPI.renderStateBox(contentEl, {
            icon: "⚠️",
            title: "Movie Details Unavailable",
            desc: err.message,
            actionHtml: `<a class="btn btn-primary" href="/pages/movies.html">Back to Movies</a>`
          });
        }
      }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "movie-details") {
      initMovieDetailsPage();
    }
  });
})();
