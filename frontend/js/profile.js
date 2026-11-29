/* ============================================================
   CineVerse — User Profile, Booking History & Account Settings
   ============================================================ */

(function () {
  let bookingsCache = [];
  let bookingFilter = "all";

  function switchProfileTab(tabName) {
    document.querySelectorAll("[data-profile-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.profileTab === tabName);
    });
    document.querySelectorAll(".dash-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `panel-${tabName}`);
    });
  }

  function renderProfileStats(user, stats) {
    document.getElementById("profileHeading").textContent = user.name;
    document.getElementById("profileSub").textContent = `${user.email} · ${user.city || "Mumbai"} · Member since ${CineAPI.formatDate(user.joined)}`;
    document.getElementById("statActiveBookings").textContent = stats.activeBookings;
    document.getElementById("statTotalTickets").textContent = stats.totalTickets;
    document.getElementById("statTotalSpent").textContent = CineAPI.formatCurrency(stats.totalSpent);
    document.getElementById("statFavourites").textContent = stats.favouritesCount;

    // Populate settings inputs
    document.getElementById("setName").value = user.name || "";
    document.getElementById("setEmail").value = user.email || "";
    document.getElementById("setPhone").value = user.phone || "";
    const citySelect = document.getElementById("setCity");
    if (citySelect && user.city) citySelect.value = user.city;

    document.getElementById("prefEmail").checked = Boolean(user.preferences?.emailNotifications);
    document.getElementById("prefReleases").checked = Boolean(user.preferences?.newReleaseAlerts);
    document.getElementById("prefPromo").checked = Boolean(user.preferences?.promoOffers);
  }

  function renderBookingsList() {
    const container = document.getElementById("bookingHistoryList");
    if (!container) return;

    const list =
      bookingFilter === "all"
        ? bookingsCache
        : bookingsCache.filter((b) => b.status === bookingFilter);

    if (list.length === 0) {
      CineAPI.renderStateBox(container, {
        icon: "🎟️",
        title: "No Bookings Found",
        desc:
          bookingFilter === "all"
            ? "You haven't booked any tickets yet. Discover movies and reserve your seats."
            : `No ${bookingFilter} bookings to show.`,
        actionHtml: `<a class="btn btn-primary" href="/pages/movies.html">Browse Movies</a>`
      });
      return;
    }

    container.innerHTML = list
      .map((b) => {
        const poster = CineAPI.getPosterUrl(b);
        const badgeClass =
          b.status === "confirmed" ? "badge-success" : b.status === "cancelled" ? "badge-danger" : "badge-cream";
        return `
          <div class="booking-item-card">
            <div class="booking-item-left">
              <img class="booking-item-poster" src="${CineAPI.escapeHtml(poster)}" alt="${CineAPI.escapeHtml(b.movieTitle)}"
                onerror="this.onerror=null;this.src='${CineAPI.POSTER_FALLBACK}'" />
              <div>
                <div style="font-family:monospace;font-size:0.78rem;color:var(--cream);margin-bottom:4px;">${CineAPI.escapeHtml(b.bookingRef)}</div>
                <a href="/pages/movie-details.html?id=${b.movieId}" style="font-family:var(--font-heading);font-weight:700;font-size:1.05rem;">
                  ${CineAPI.escapeHtml(b.movieTitle)}
                </a>
                <div style="font-size:0.84rem;color:var(--lavender);margin-top:4px;">
                  ${CineAPI.escapeHtml(b.cinemaName)} (${CineAPI.escapeHtml(b.city)}) · ${CineAPI.escapeHtml(b.screen)}
                </div>
                <div style="font-size:0.84rem;color:var(--lavender);margin-top:2px;">
                  📅 ${CineAPI.escapeHtml(CineAPI.formatDate(b.date))} · 🕐 ${CineAPI.escapeHtml(b.showtime)} · 💺 ${CineAPI.escapeHtml(b.seats.join(", "))}
                </div>
              </div>
            </div>

            <div class="booking-item-right">
              <div style="font-size:1.15rem;font-weight:800;color:var(--cream);">${CineAPI.formatCurrency(b.totalAmount)}</div>
              <span class="badge ${badgeClass}">${CineAPI.escapeHtml(b.status)}</span>
              ${
                b.status !== "cancelled"
                  ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-booking="${b.id}">Cancel Booking</button>`
                  : ""
              }
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll("[data-cancel-booking]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.cancelBooking;
        if (!window.confirm("Cancel this booking and release its seats?")) return;
        btn.disabled = true;
        try {
          await CineAPI.apiRequest(`/api/bookings/${id}/cancel`, { method: "PATCH" });
          CineAPI.showToast("Booking cancelled and seats released.", "success");
          await loadProfileData();
        } catch (err) {
          CineAPI.showToast(err.message, "error");
          btn.disabled = false;
        }
      });
    });
  }

  async function renderProfileFavourites() {
    const grid = document.getElementById("profileFavouritesGrid");
    if (!grid) return;

    try {
      const data = await CineAPI.apiRequest("/api/favourites");
      const favs = data.favourites || [];
      if (favs.length === 0) {
        grid.classList.remove("movies-grid");
        CineAPI.renderStateBox(grid, {
          icon: "♥",
          title: "No Saved Favourites",
          desc: "Heart any movie to save it to your account.",
          actionHtml: `<a class="btn btn-primary" href="/pages/movies.html">Explore Movies</a>`
        });
        return;
      }

      grid.classList.add("movies-grid");
      grid.innerHTML = "";
      favs.forEach((f) => {
        const card = CineUI.buildMovieCard(
          {
            id: f.movieId,
            title: f.title,
            posterPath: f.posterPath,
            posterUrl: f.posterUrl,
            releaseYear: f.releaseYear,
            voteAverage: f.voteAverage,
            isBookable: f.isBookable,
            bookingStatus: f.bookingStatus
          },
          {
            onFavouriteChanged: (active) => {
              if (!active) loadProfileData();
            }
          }
        );
        grid.appendChild(card);
      });
    } catch (err) {
      grid.innerHTML = `<p style="color:var(--danger);">${CineAPI.escapeHtml(err.message)}</p>`;
    }
  }

  async function loadProfileData() {
    const [profileRes, bookingsRes] = await Promise.all([
      CineAPI.apiRequest("/api/users/profile"),
      CineAPI.apiRequest("/api/bookings/my")
    ]);
    CineAuth.setUserState(profileRes.user);
    CineUI.renderNavbar(profileRes.user);
    renderProfileStats(profileRes.user, profileRes.stats);
    bookingsCache = bookingsRes.bookings || [];
    renderBookingsList();
    renderProfileFavourites();
  }

  async function initProfilePage() {
    const user = await CineAuth.requireLogin();
    if (!user) return;

    document.querySelectorAll("[data-profile-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchProfileTab(btn.dataset.profileTab));
    });

    document.querySelectorAll("[data-booking-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        bookingFilter = btn.dataset.bookingFilter;
        document.querySelectorAll("[data-booking-filter]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderBookingsList();
      });
    });

    // Save Profile
    document.getElementById("profileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const res = await CineAPI.apiRequest("/api/users/profile", {
          method: "PUT",
          body: {
            name: document.getElementById("setName").value.trim(),
            email: document.getElementById("setEmail").value.trim(),
            phone: document.getElementById("setPhone").value.trim(),
            city: document.getElementById("setCity").value
          }
        });
        CineAuth.setUserState(res.user);
        CineUI.renderNavbar(res.user);
        CineAPI.showToast("Profile saved to MongoDB!", "success");
        await loadProfileData();
      } catch (err) {
        CineAPI.showToast(err.message, "error");
      } finally {
        btn.disabled = false;
      }
    });

    // Update Password
    document.getElementById("passwordForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById("currentPassword").value;
      const newPassword = document.getElementById("newPassword").value;
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await CineAPI.apiRequest("/api/users/password", {
          method: "PUT",
          body: { currentPassword, newPassword }
        });
        document.getElementById("currentPassword").value = "";
        document.getElementById("newPassword").value = "";
        CineAPI.showToast("Password updated securely!", "success");
      } catch (err) {
        CineAPI.showToast(err.message, "error");
      } finally {
        btn.disabled = false;
      }
    });

    // Preferences
    document.getElementById("savePrefsBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await CineAPI.apiRequest("/api/users/preferences", {
          method: "PUT",
          body: {
            emailNotifications: document.getElementById("prefEmail").checked,
            newReleaseAlerts: document.getElementById("prefReleases").checked,
            promoOffers: document.getElementById("prefPromo").checked
          }
        });
        CineAPI.showToast("Notification preferences saved!", "success");
      } catch (err) {
        CineAPI.showToast(err.message, "error");
      } finally {
        btn.disabled = false;
      }
    });

    try {
      await loadProfileData();
    } catch (err) {
      CineAPI.showToast(err.message, "error");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "profile") {
      initProfilePage();
    }
  });
})();
