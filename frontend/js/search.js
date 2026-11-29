/* ============================================================
   CineVerse — Live Debounced Movie Search Suggestions
   ============================================================ */

(function () {
  function attachLiveSearch(inputEl, suggestionsEl, formEl) {
    if (!inputEl || !suggestionsEl) return;

    let activeController = null;

    const closeDropdown = () => {
      suggestionsEl.classList.remove("open");
    };

    const runSuggestionQuery = CineAPI.debounce(async (query) => {
      const trimmed = query.trim();
      if (trimmed.length < 2) {
        closeDropdown();
        return;
      }

      if (activeController) activeController.abort();
      activeController = new AbortController();

      suggestionsEl.innerHTML = `<div class="suggestion-empty">Searching movies...</div>`;
      suggestionsEl.classList.add("open");

      try {
        const data = await CineAPI.apiRequest(
          `/api/movies/search?query=${encodeURIComponent(trimmed)}&page=1`,
          { signal: activeController.signal }
        );
        const results = (data.results || []).slice(0, 6);

        if (results.length === 0) {
          suggestionsEl.innerHTML = `<div class="suggestion-empty">No movies found for "${CineAPI.escapeHtml(trimmed)}".</div>`;
          return;
        }

        suggestionsEl.innerHTML =
          results
            .map((m) => {
              const poster = CineAPI.getPosterUrl(m);
              const year = m.releaseYear || "TBA";
              const rating = m.voteAverage ? `★ ${m.voteAverage}` : "Unrated";
              return `
                <a class="suggestion-item" href="/pages/movie-details.html?id=${m.id}">
                  <img class="suggestion-poster" src="${CineAPI.escapeHtml(poster)}" alt="${CineAPI.escapeHtml(m.title)}"
                    onerror="this.src='${CineAPI.POSTER_FALLBACK}'" />
                  <div class="suggestion-info">
                    <div class="suggestion-title">${CineAPI.escapeHtml(m.title)}</div>
                    <div class="suggestion-meta">
                      <span>${CineAPI.escapeHtml(year)}</span>
                      <span>${rating}</span>
                    </div>
                  </div>
                </a>
              `;
            })
            .join("") +
          `<button type="button" class="suggestion-footer" data-view-all>See all results for "${CineAPI.escapeHtml(trimmed)}" →</button>`;

        const viewAllBtn = suggestionsEl.querySelector("[data-view-all]");
        if (viewAllBtn) {
          viewAllBtn.addEventListener("click", () => {
            window.location.href = `/pages/movies.html?query=${encodeURIComponent(trimmed)}`;
          });
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        if (err.code === "TMDB_NOT_CONFIGURED") {
          suggestionsEl.innerHTML = `<div class="suggestion-empty">TMDB API key not configured in .env yet.</div>`;
        } else {
          suggestionsEl.innerHTML = `<div class="suggestion-empty">${CineAPI.escapeHtml(err.message)}</div>`;
        }
      }
    }, 300);

    inputEl.addEventListener("input", () => runSuggestionQuery(inputEl.value));

    inputEl.addEventListener("focus", () => {
      if (inputEl.value.trim().length >= 2 && suggestionsEl.innerHTML.trim()) {
        suggestionsEl.classList.add("open");
      }
    });

    if (formEl) {
      formEl.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = inputEl.value.trim();
        if (!q) return;
        closeDropdown();
        window.location.href = `/pages/movies.html?query=${encodeURIComponent(q)}`;
      });
    }

    document.addEventListener("click", (e) => {
      if (!suggestionsEl.contains(e.target) && e.target !== inputEl) {
        closeDropdown();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDropdown();
    });
  }

  window.CineSearch = { attachLiveSearch };
})();
