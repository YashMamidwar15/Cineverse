/* ============================================================
   CineVerse — Favourites Controller & Shared Toggle Helper
   ============================================================ */

(function () {
  async function toggleFavourite(movie, buttonEl) {
    const user = await CineAuth.initAuth();
    if (!user) {
      CineAPI.showToast("Please sign in to save favourites.", "error");
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      setTimeout(() => {
        window.location.href = `/pages/login.html?next=${next}`;
      }, 650);
      return null;
    }

    const movieId = Number(movie.id || movie.movieId);
    const currentlySaved = CineAuth.isFavourite(movieId);

    if (buttonEl) buttonEl.disabled = true;

    try {
      if (currentlySaved) {
        await CineAPI.apiRequest(`/api/favourites/${movieId}`, { method: "DELETE" });
        CineAuth.setFavouriteLocal(movieId, false);
        CineAPI.showToast(`Removed "${movie.title}" from favourites.`, "info");
        return false;
      } else {
        await CineAPI.apiRequest("/api/favourites", {
          method: "POST",
          body: {
            movieId,
            title: movie.title,
            posterPath: movie.posterPath || null,
            backdropPath: movie.backdropPath || null,
            releaseDate: movie.releaseDate || "",
            voteAverage: movie.voteAverage || 0,
            overview: movie.overview || "",
            genres: Array.isArray(movie.genres)
              ? movie.genres.map((g) => (typeof g === "string" ? g : g.name)).filter(Boolean)
              : []
          }
        });
        CineAuth.setFavouriteLocal(movieId, true);
        CineAPI.showToast(`Added "${movie.title}" to favourites!`, "success");
        return true;
      }
    } catch (err) {
      CineAPI.showToast(err.message || "Could not update favourites.", "error");
      return currentlySaved;
    } finally {
      if (buttonEl) buttonEl.disabled = false;
    }
  }

  async function initFavouritesPage() {
    const grid = document.getElementById("favouritesGrid");
    const countEl = document.getElementById("favouritesCount");
    if (!grid) return;

    const user = await CineAuth.requireLogin();
    if (!user) return;

    CineUI.renderSkeletonCards(grid, 6);

    try {
      const data = await CineAPI.apiRequest("/api/favourites");
      const favs = data.favourites || [];
      if (countEl) countEl.textContent = `${favs.length} saved movie${favs.length === 1 ? "" : "s"}`;

      if (favs.length === 0) {
        CineAPI.renderStateBox(grid, {
          icon: "♥",
          title: "No Favourites Yet",
          desc: "Browse movies and click the heart icon to save films you want to watch or book later.",
          actionHtml: `<a class="btn btn-primary" href="/pages/movies.html">Explore Movies</a>`
        });
        grid.classList.remove("movies-grid");
        return;
      }

      grid.classList.add("movies-grid");
      grid.innerHTML = "";
      favs.forEach((f) => {
        const movieObj = {
          id: f.movieId,
          title: f.title,
          posterPath: f.posterPath,
          posterUrl: f.posterUrl,
          releaseYear: f.releaseYear,
          voteAverage: f.voteAverage,
          isBookable: f.isBookable,
          bookingStatus: f.bookingStatus
        };
        const card = CineUI.buildMovieCard(movieObj, {
          onFavouriteChanged: (isNowFav) => {
            if (!isNowFav) {
              card.remove();
              const remaining = grid.querySelectorAll(".movie-card").length;
              if (countEl) countEl.textContent = `${remaining} saved movie${remaining === 1 ? "" : "s"}`;
              if (remaining === 0) {
                grid.classList.remove("movies-grid");
                CineAPI.renderStateBox(grid, {
                  icon: "♥",
                  title: "No Favourites Yet",
                  desc: "Browse movies and click the heart icon to save films you want to watch or book later.",
                  actionHtml: `<a class="btn btn-primary" href="/pages/movies.html">Explore Movies</a>`
                });
              }
            }
          }
        });
        grid.appendChild(card);
      });
    } catch (err) {
      grid.classList.remove("movies-grid");
      CineAPI.renderStateBox(grid, {
        icon: "⚠️",
        title: "Could Not Load Favourites",
        desc: err.message
      });
    }
  }

  window.CineFavourites = {
    toggleFavourite,
    initFavouritesPage
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "favourites") {
      initFavouritesPage();
    }
  });
})();
