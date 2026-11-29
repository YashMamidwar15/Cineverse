/* ============================================================
   CineVerse — Shared Navbar, Footer & Movie Card Components
   ============================================================ */

(function () {
  function getActivePage() {
    return document.body.dataset.page || "home";
  }

  function renderNavbar(user) {
    const mount = document.getElementById("siteHeader");
    if (!mount) return;
    const active = getActivePage();

    const authSection = user
      ? `
        <div class="nav-user-wrap" id="navUserWrap">
          <button type="button" class="nav-user-btn" id="navUserBtn" aria-expanded="false" aria-haspopup="true">
            <span class="user-avatar-sm">${CineAPI.escapeHtml(CineAuth.getInitials(user.name))}</span>
            <span>${CineAPI.escapeHtml(user.name.split(" ")[0])}</span>
            <span aria-hidden="true">▾</span>
          </button>
          <div class="nav-dropdown" id="navDropdown" role="menu">
            <div class="dropdown-header">
              <div class="dropdown-name">${CineAPI.escapeHtml(user.name)}</div>
              <div class="dropdown-email">${CineAPI.escapeHtml(user.email)}</div>
            </div>
            <a class="dropdown-item" href="/pages/profile.html" role="menuitem">My Profile & Bookings</a>
            <a class="dropdown-item" href="/pages/favourites.html" role="menuitem">My Favourites</a>
            ${
              user.role === "admin"
                ? `<a class="dropdown-item" href="/pages/admin.html" role="menuitem">Admin Panel</a>`
                : ""
            }
            <div class="dropdown-divider"></div>
            <button type="button" class="dropdown-item danger" id="navLogoutBtn" role="menuitem">Sign Out</button>
          </div>
        </div>
      `
      : `
        <a class="btn btn-outline btn-sm" href="/pages/login.html">Sign In</a>
        <a class="btn btn-primary btn-sm" href="/pages/register.html">Register</a>
      `;

    mount.innerHTML = `
      <header class="navbar" id="mainNavbar">
        <div class="container nav-inner">
          <a class="brand-logo" href="/index.html" aria-label="CineVerse Home">
            <span class="brand-mark">CV</span>
            <span>Cine<span class="brand-accent">Verse</span></span>
          </a>

          <nav class="nav-links" aria-label="Primary">
            <a class="nav-link ${active === "home" ? "active" : ""}" href="/index.html">Home</a>
            <a class="nav-link ${active === "movies" ? "active" : ""}" href="/pages/movies.html?category=now-showing">Now Showing</a>
            <a class="nav-link" href="/pages/movies.html?category=popular">Discover</a>
            <a class="nav-link ${active === "booking" ? "active" : ""}" href="/pages/booking.html">Book Tickets</a>
            <a class="nav-link ${active === "favourites" ? "active" : ""}" href="/pages/favourites.html">Favourites</a>
            ${
              user && user.role === "admin"
                ? `<a class="nav-link ${active === "admin" ? "active" : ""}" href="/pages/admin.html">Admin</a>`
                : ""
            }
          </nav>

          <div class="nav-search">
            <form id="navSearchForm" class="nav-search-box" role="search">
              <input type="search" id="navSearchInput" placeholder="Search movies..." autocomplete="off" aria-label="Search movies" />
              <button type="submit" class="nav-search-btn" aria-label="Submit search">🔍</button>
            </form>
            <div class="search-suggestions" id="navSearchSuggestions"></div>
          </div>

          <div class="nav-actions">
            ${authSection}
            <button type="button" class="hamburger" id="hamburgerBtn" aria-label="Toggle Menu" aria-expanded="false">☰</button>
          </div>
        </div>
      </header>

      <div class="mobile-drawer" id="mobileDrawer">
        <form id="mobileSearchForm" class="nav-search-box" role="search">
          <input type="search" id="mobileSearchInput" placeholder="Search movies..." autocomplete="off" aria-label="Search movies" />
          <button type="submit" class="nav-search-btn" aria-label="Submit search">🔍</button>
        </form>
        <div class="search-suggestions" id="mobileSearchSuggestions" style="position:static;margin-top:8px;"></div>
        <div class="mobile-drawer-links">
          <a class="nav-link ${active === "home" ? "active" : ""}" href="/index.html">Home</a>
          <a class="nav-link ${active === "movies" ? "active" : ""}" href="/pages/movies.html">Discover Movies</a>
          <a class="nav-link ${active === "booking" ? "active" : ""}" href="/pages/booking.html">Book Tickets</a>
          <a class="nav-link ${active === "favourites" ? "active" : ""}" href="/pages/favourites.html">Favourites</a>
          ${user ? `<a class="nav-link ${active === "profile" ? "active" : ""}" href="/pages/profile.html">My Profile & Bookings</a>` : ""}
          ${user && user.role === "admin" ? `<a class="nav-link ${active === "admin" ? "active" : ""}" href="/pages/admin.html">Admin Panel</a>` : ""}
        </div>
      </div>
    `;

    // Scroll shadow
    const navbar = document.getElementById("mainNavbar");
    window.addEventListener("scroll", () => {
      navbar?.classList.toggle("scrolled", window.scrollY > 24);
    });

    // User dropdown
    const userBtn = document.getElementById("navUserBtn");
    const dropdown = document.getElementById("navDropdown");
    const userWrap = document.getElementById("navUserWrap");
    if (userBtn && dropdown) {
      userBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle("open");
        userBtn.setAttribute("aria-expanded", String(isOpen));
      });
      document.addEventListener("click", (e) => {
        if (userWrap && !userWrap.contains(e.target)) {
          dropdown.classList.remove("open");
          userBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    const logoutBtn = document.getElementById("navLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => CineAuth.logout());
    }

    // Mobile drawer toggle
    const hamburgerBtn = document.getElementById("hamburgerBtn");
    const mobileDrawer = document.getElementById("mobileDrawer");
    if (hamburgerBtn && mobileDrawer) {
      hamburgerBtn.addEventListener("click", () => {
        const open = mobileDrawer.classList.toggle("open");
        hamburgerBtn.setAttribute("aria-expanded", String(open));
      });
    }

    // Wire live search bars
    if (window.CineSearch) {
      CineSearch.attachLiveSearch(
        document.getElementById("navSearchInput"),
        document.getElementById("navSearchSuggestions"),
        document.getElementById("navSearchForm")
      );
      CineSearch.attachLiveSearch(
        document.getElementById("mobileSearchInput"),
        document.getElementById("mobileSearchSuggestions"),
        document.getElementById("mobileSearchForm")
      );
    }
  }

  function renderFooter() {
    const mount = document.getElementById("siteFooter");
    if (!mount) return;
    mount.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <a class="brand-logo" href="/index.html">
                <span class="brand-mark">CV</span>
                <span>Cine<span class="brand-accent">Verse</span></span>
              </a>
              <p class="footer-desc">
                Discover real movies powered by TMDB and book seats across CineVerse demonstration venues with live availability tracking.
              </p>
            </div>
            <div>
              <h4 class="footer-heading">Discover</h4>
              <div class="footer-links">
                <a href="/pages/movies.html?category=now-showing">Now Showing (In Theatres)</a>
                <a href="/pages/movies.html?category=trending">Trending Movies</a>
                <a href="/pages/movies.html?category=upcoming">Upcoming Releases</a>
                <a href="/pages/movies.html?category=top-rated">Top Rated</a>
              </div>
            </div>
            <div>
              <h4 class="footer-heading">Experience</h4>
              <div class="footer-links">
                <a href="/pages/booking.html">Book Tickets</a>
                <a href="/pages/favourites.html">Saved Favourites</a>
                <a href="/pages/profile.html">My Bookings</a>
                <a href="/pages/movies.html?category=popular">Popular Films</a>
              </div>
            </div>
            <div>
              <h4 class="footer-heading">Account</h4>
              <div class="footer-links">
                <a href="/pages/login.html">Sign In</a>
                <a href="/pages/register.html">Create Account</a>
                <a href="/pages/profile.html">Profile & Settings</a>
              </div>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} CineVerse. All rights reserved.</span>
            <span>Movie data provided by TMDB API. Booking uses a local demonstration cinema system.</span>
          </div>
        </div>
      </footer>
    `;
  }

  function buildMovieCard(movie, options = {}) {
    const id = movie.id || movie.movieId;
    const isFav = CineAuth.isFavourite(id);
    const poster = CineAPI.getPosterUrl(movie);
    const rating = movie.voteAverage ? `★ ${movie.voteAverage}` : "★ N/A";
    const year = movie.releaseYear || (movie.releaseDate ? movie.releaseDate.slice(0, 4) : "TBA");

    // Strict theatrical availability status from backend
    const isBookable = movie.isBookable === true && movie.bookingStatus === "now_showing";
    const isUpcoming = !isBookable && movie.bookingStatus === "upcoming";

    let statusPillHtml = "";
    let actionsHtml = "";

    if (isBookable) {
      statusPillHtml = `<span class="card-status-pill now-showing">Now Showing</span>`;
      actionsHtml = `
        <a class="btn btn-outline btn-sm" href="/pages/movie-details.html?id=${id}">Details</a>
        <a class="btn btn-primary btn-sm" href="/pages/booking.html?id=${id}">Book Tickets</a>
      `;
    } else if (isUpcoming) {
      statusPillHtml = `<span class="card-status-pill coming-soon">Coming Soon</span>`;
      actionsHtml = `
        <a class="btn btn-outline btn-sm" href="/pages/movie-details.html?id=${id}">Coming Soon</a>
      `;
    } else {
      actionsHtml = `
        <a class="btn btn-outline btn-sm" href="/pages/movie-details.html?id=${id}">View Details</a>
      `;
    }

    const card = document.createElement("article");
    card.className = "movie-card";
    card.innerHTML = `
      <div class="movie-poster-wrap">
        <a href="/pages/movie-details.html?id=${id}" aria-label="View details for ${CineAPI.escapeHtml(movie.title)}">
          <img
            class="movie-poster"
            src="${CineAPI.escapeHtml(poster)}"
            alt="${CineAPI.escapeHtml(movie.title)} poster"
            loading="lazy"
            onerror="this.onerror=null;this.src='${CineAPI.POSTER_FALLBACK}'"
          />
        </a>
        <span class="card-rating-badge">${rating}</span>
        ${statusPillHtml}
        <button
          type="button"
          class="card-fav-btn ${isFav ? "active" : ""}"
          aria-label="${isFav ? "Remove from favourites" : "Add to favourites"}"
          title="${isFav ? "Remove from favourites" : "Add to favourites"}"
        >${isFav ? "♥" : "♡"}</button>
      </div>
      <div class="movie-card-body">
        <a href="/pages/movie-details.html?id=${id}" class="movie-card-title">${CineAPI.escapeHtml(movie.title)}</a>
        <div class="movie-card-meta">
          <span>${CineAPI.escapeHtml(year)}</span>
          <span>${movie.originalLanguage ? CineAPI.escapeHtml(movie.originalLanguage.toUpperCase()) : ""}</span>
        </div>
        <div class="movie-card-actions">
          ${actionsHtml}
        </div>
      </div>
    `;

    const favBtn = card.querySelector(".card-fav-btn");
    favBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const result = await CineFavourites.toggleFavourite(movie, favBtn);
      if (typeof result === "boolean") {
        favBtn.classList.toggle("active", result);
        favBtn.textContent = result ? "♥" : "♡";
        favBtn.setAttribute("aria-label", result ? "Remove from favourites" : "Add to favourites");
        if (options.onFavouriteChanged) options.onFavouriteChanged(result);
      }
    });

    return card;
  }

  function renderSkeletonCards(container, count = 6) {
    if (!container) return;
    container.innerHTML = Array.from({ length: count })
      .map(() => `<div class="skeleton skeleton-card"></div>`)
      .join("");
  }

  async function initSharedLayout() {
    renderFooter();
    const user = await CineAuth.initAuth();
    renderNavbar(user);

    const params = new URLSearchParams(window.location.search);
    if (params.get("auth") === "denied") {
      CineAPI.showToast("Admin privileges are required to view that page.", "error");
    }
  }

  window.CineUI = {
    renderNavbar,
    renderFooter,
    buildMovieCard,
    renderSkeletonCards,
    initSharedLayout
  };

  document.addEventListener("DOMContentLoaded", () => {
    initSharedLayout();
  });
})();
