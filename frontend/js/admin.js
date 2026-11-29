/* ============================================================
   CineVerse — Admin Panel Controller (Real MongoDB Data)
   ============================================================ */

(function () {
  function switchAdminTab(name) {
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.adminTab === name);
    });
    document.querySelectorAll(".dash-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `admin-${name}`);
    });
  }

  async function loadOverview() {
    const data = await CineAPI.apiRequest("/api/admin/overview");
    const s = data.stats;
    document.getElementById("admRevenue").textContent = CineAPI.formatCurrency(s.totalRevenue);
    document.getElementById("admTickets").textContent = s.totalTickets;
    document.getElementById("admUsers").textContent = s.usersCount;
    document.getElementById("admFavourites").textContent = s.favouritesCount;

    const topMoviesEl = document.getElementById("admTopMovies");
    if (topMoviesEl) {
      topMoviesEl.innerHTML = data.topMovies.length
        ? data.topMovies
            .map(
              (m, i) => `
              <div class="toggle-row">
                <div>
                  <strong>#${i + 1} ${CineAPI.escapeHtml(m.movieTitle)}</strong>
                  <div style="font-size:0.8rem;color:var(--lavender);">${m.tickets} tickets · ${m.bookings} booking(s)</div>
                </div>
                <strong style="color:var(--cream);">${CineAPI.formatCurrency(m.revenue)}</strong>
              </div>
            `
            )
            .join("")
        : `<p style="color:var(--lavender);font-size:0.9rem;">No confirmed bookings yet.</p>`;
    }

    const cityEl = document.getElementById("admCityRevenue");
    if (cityEl) {
      cityEl.innerHTML = data.revenueByCity.length
        ? data.revenueByCity
            .map(
              (c) => `
              <div class="toggle-row">
                <span>${CineAPI.escapeHtml(c.city)}</span>
                <strong style="color:var(--cream);">${CineAPI.formatCurrency(c.amount)}</strong>
              </div>
            `
            )
            .join("")
        : `<p style="color:var(--lavender);font-size:0.9rem;">No city revenue data yet.</p>`;
    }
  }

  async function loadBookings() {
    const search = document.getElementById("admBookingSearch")?.value.trim() || "";
    const status = document.getElementById("admBookingStatus")?.value || "";
    const qs = new URLSearchParams();
    if (search) qs.set("search", search);
    if (status && status !== "all") qs.set("status", status);

    const data = await CineAPI.apiRequest(`/api/admin/bookings?${qs.toString()}`);
    const tbody = document.getElementById("admBookingsBody");
    if (!tbody) return;

    if (!data.bookings.length) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--lavender);padding:24px;">No bookings found.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.bookings
      .map((b) => {
        const badge = b.status === "confirmed" ? "badge-success" : b.status === "cancelled" ? "badge-danger" : "badge-cream";
        return `
          <tr>
            <td style="font-family:monospace;color:var(--cream);">${CineAPI.escapeHtml(b.bookingRef)}</td>
            <td><strong>${CineAPI.escapeHtml(b.userName)}</strong><br><span style="font-size:0.76rem;color:var(--lavender);">${CineAPI.escapeHtml(b.userEmail)}</span></td>
            <td>${CineAPI.escapeHtml(b.movieTitle)}</td>
            <td>${CineAPI.escapeHtml(b.cinemaName)} (${CineAPI.escapeHtml(b.city)})</td>
            <td>${CineAPI.escapeHtml(b.date)}<br><span style="font-size:0.78rem;color:var(--lavender);">${CineAPI.escapeHtml(b.showtime)}</span></td>
            <td>${CineAPI.escapeHtml(b.seats.join(", "))}</td>
            <td style="color:var(--cream);font-weight:700;">${CineAPI.formatCurrency(b.totalAmount)}</td>
            <td>
              <span class="badge ${badge}">${CineAPI.escapeHtml(b.status)}</span>
              ${
                b.status !== "cancelled"
                  ? `<button type="button" class="btn btn-danger btn-sm" style="margin-left:6px;" data-adm-cancel="${b.id}">Cancel</button>`
                  : ""
              }
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-adm-cancel]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!window.confirm("Cancel this customer booking and release its seats?")) return;
        try {
          await CineAPI.apiRequest(`/api/admin/bookings/${btn.dataset.admCancel}/status`, {
            method: "PATCH",
            body: { status: "cancelled" }
          });
          CineAPI.showToast("Booking cancelled.", "success");
          await Promise.all([loadBookings(), loadOverview()]);
        } catch (err) {
          CineAPI.showToast(err.message, "error");
        }
      });
    });
  }

  async function loadUsers() {
    const search = document.getElementById("admUserSearch")?.value.trim() || "";
    const status = document.getElementById("admUserStatus")?.value || "";
    const qs = new URLSearchParams();
    if (search) qs.set("search", search);
    if (status && status !== "all") qs.set("status", status);

    const data = await CineAPI.apiRequest(`/api/admin/users?${qs.toString()}`);
    const tbody = document.getElementById("admUsersBody");
    if (!tbody) return;

    const currentAdmin = CineAuth.getUser();

    tbody.innerHTML = data.users
      .map((u) => {
        const isSelf = currentAdmin && currentAdmin.id === u.id;
        return `
          <tr>
            <td><strong>${CineAPI.escapeHtml(u.name)}</strong> ${u.role === "admin" ? `<span class="badge badge-cream">Admin</span>` : ""}</td>
            <td style="color:var(--lavender);">${CineAPI.escapeHtml(u.email)}</td>
            <td>${CineAPI.escapeHtml(u.city || "—")}</td>
            <td>${u.bookingsCount}</td>
            <td style="color:var(--cream);font-weight:700;">${CineAPI.formatCurrency(u.totalSpent)}</td>
            <td><span class="badge ${u.status === "active" ? "badge-success" : "badge-danger"}">${CineAPI.escapeHtml(u.status)}</span></td>
            <td>
              ${
                isSelf
                  ? `<span style="font-size:0.78rem;color:var(--lavender);">Current session</span>`
                  : `<button type="button" class="btn btn-sm ${u.status === "banned" ? "btn-outline" : "btn-danger"}" data-toggle-user="${u.id}" data-next-status="${u.status === "banned" ? "active" : "banned"}">
                      ${u.status === "banned" ? "Unban" : "Ban"}
                    </button>`
              }
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-toggle-user]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          const res = await CineAPI.apiRequest(`/api/admin/users/${btn.dataset.toggleUser}/status`, {
            method: "PATCH",
            body: { status: btn.dataset.nextStatus }
          });
          CineAPI.showToast(res.message, "success");
          await loadUsers();
        } catch (err) {
          CineAPI.showToast(err.message, "error");
        }
      });
    });
  }

  async function loadOffers() {
    const data = await CineAPI.apiRequest("/api/admin/offers");
    const tbody = document.getElementById("admOffersBody");
    if (!tbody) return;

    if (!data.offers.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--lavender);padding:24px;">No promo offers created yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.offers
      .map((o) => {
        const discLabel = o.discountType === "flat" ? `₹${o.discountValue}` : `${o.discountValue}%`;
        return `
          <tr>
            <td><strong>${CineAPI.escapeHtml(o.title)}</strong></td>
            <td style="font-family:monospace;color:var(--cream);font-weight:700;">${CineAPI.escapeHtml(o.code)}</td>
            <td>${discLabel}</td>
            <td>${CineAPI.formatCurrency(o.minAmount)}</td>
            <td>${CineAPI.escapeHtml(CineAPI.formatDate(o.expiryDate))}</td>
            <td>${o.uses}</td>
            <td>
              <span class="badge ${o.status === "active" ? "badge-success" : "badge-muted"}">${CineAPI.escapeHtml(o.status)}</span>
              <button type="button" class="btn btn-outline btn-sm" style="margin-left:6px;" data-toggle-offer="${o._id}">${o.status === "active" ? "Pause" : "Activate"}</button>
              <button type="button" class="btn btn-danger btn-sm" style="margin-left:4px;" data-del-offer="${o._id}">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-toggle-offer]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          const res = await CineAPI.apiRequest(`/api/admin/offers/${btn.dataset.toggleOffer}/toggle`, { method: "PATCH" });
          CineAPI.showToast(res.message, "success");
          await loadOffers();
        } catch (err) {
          CineAPI.showToast(err.message, "error");
        }
      });
    });

    tbody.querySelectorAll("[data-del-offer]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!window.confirm("Delete this promo offer permanently?")) return;
        try {
          const res = await CineAPI.apiRequest(`/api/admin/offers/${btn.dataset.delOffer}`, { method: "DELETE" });
          CineAPI.showToast(res.message, "success");
          await loadOffers();
        } catch (err) {
          CineAPI.showToast(err.message, "error");
        }
      });
    });
  }

  async function initAdminPage() {
    const admin = await CineAuth.requireAdmin();
    if (!admin) return;

    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchAdminTab(btn.dataset.adminTab));
    });

    document.getElementById("admBookingSearch")?.addEventListener("input", CineAPI.debounce(loadBookings, 300));
    document.getElementById("admBookingStatus")?.addEventListener("change", loadBookings);
    document.getElementById("admUserSearch")?.addEventListener("input", CineAPI.debounce(loadUsers, 300));
    document.getElementById("admUserStatus")?.addEventListener("change", loadUsers);

    document.getElementById("createOfferForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const res = await CineAPI.apiRequest("/api/admin/offers", {
          method: "POST",
          body: {
            title: document.getElementById("offerTitle").value.trim(),
            code: document.getElementById("offerCode").value.trim().toUpperCase(),
            discountType: document.getElementById("offerType").value,
            discountValue: Number(document.getElementById("offerValue").value),
            minAmount: Number(document.getElementById("offerMin").value || 0),
            expiryDate: document.getElementById("offerExpiry").value
          }
        });
        e.target.reset();
        CineAPI.showToast(res.message, "success");
        await loadOffers();
      } catch (err) {
        CineAPI.showToast(err.message, "error");
      } finally {
        btn.disabled = false;
      }
    });

    try {
      await Promise.all([loadOverview(), loadBookings(), loadUsers(), loadOffers()]);
    } catch (err) {
      CineAPI.showToast(err.message, "error");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "admin") {
      initAdminPage();
    }
  });
})();
