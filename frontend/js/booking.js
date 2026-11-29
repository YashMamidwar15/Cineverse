/* ============================================================
   CineVerse — Ticket Booking & Interactive Seat Selection
   Strictly restricted to movies currently showing in theatres
   with configured CineVerse demonstration cinemas & showtimes.
   ============================================================ */

(function () {
  const state = {
    movie: null,
    nowShowingList: [],
    cinemas: [],
    cities: [],
    dates: [],
    offers: [],
    seatLayout: null,
    selectedCity: "all",
    selectedCinema: null,
    selectedDate: null,
    selectedShowtime: null,
    rows: [],
    occupiedSeats: new Set(),
    selectedSeats: new Map(), // seatCode -> { seat, tier, price }
    convenienceFeePerSeat: 25,
    appliedPromo: null // { code, discount, title }
  };

  function getSubtotal() {
    let sum = 0;
    for (const s of state.selectedSeats.values()) sum += s.price;
    return sum;
  }

  function showUnavailableState({ title, message, movieId, bookingStatus }) {
    const workspace = document.getElementById("bookingWorkspace");
    const confirmWrap = document.getElementById("bookingConfirmation");
    if (workspace) workspace.style.display = "none";
    if (!confirmWrap) return;

    const isUpcoming = bookingStatus === "upcoming";
    confirmWrap.style.display = "block";
    CineAPI.renderStateBox(confirmWrap, {
      icon: isUpcoming ? "🗓️" : "🎬",
      title: title || (isUpcoming ? "Coming Soon to Theatres" : "Booking Unavailable"),
      desc: message || "This movie is currently not available for theatrical booking.",
      actionHtml: `
        <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
          <a class="btn btn-primary" href="/pages/movies.html?category=now-showing">Browse Now Showing</a>
          ${movieId ? `<a class="btn btn-outline" href="/pages/movie-details.html?id=${movieId}">View Movie Details</a>` : ""}
        </div>
      `
    });
  }

  function updateSummary() {
    const movieEl = document.getElementById("sumMovie");
    const cinemaEl = document.getElementById("sumCinema");
    const dateTimeEl = document.getElementById("sumDateTime");
    const seatsEl = document.getElementById("sumSeats");
    const subtotalEl = document.getElementById("sumSubtotal");
    const feeEl = document.getElementById("sumFee");
    const discountRow = document.getElementById("sumDiscountRow");
    const discountEl = document.getElementById("sumDiscount");
    const totalEl = document.getElementById("sumTotal");
    const confirmBtn = document.getElementById("confirmBookingBtn");

    if (movieEl) movieEl.textContent = state.movie ? state.movie.title : "Not selected";
    if (cinemaEl) {
      cinemaEl.textContent = state.selectedCinema
        ? `${state.selectedCinema.name} (${state.selectedCinema.city})`
        : "Not selected";
    }
    if (dateTimeEl) {
      dateTimeEl.textContent =
        state.selectedDate && state.selectedShowtime
          ? `${CineAPI.formatDate(state.selectedDate)} · ${state.selectedShowtime}`
          : "Not selected";
    }

    const seatList = [...state.selectedSeats.keys()].sort();
    if (seatsEl) seatsEl.textContent = seatList.length > 0 ? seatList.join(", ") : "None selected";

    const subtotal = getSubtotal();
    const fee = seatList.length * state.convenienceFeePerSeat;
    const discount = state.appliedPromo ? Math.min(state.appliedPromo.discount, subtotal) : 0;
    const total = Math.max(0, subtotal + fee - discount);

    if (subtotalEl) subtotalEl.textContent = CineAPI.formatCurrency(subtotal);
    if (feeEl) feeEl.textContent = CineAPI.formatCurrency(fee);

    if (discountRow && discountEl) {
      if (discount > 0 && state.appliedPromo) {
        discountRow.style.display = "flex";
        discountEl.textContent = `-${CineAPI.formatCurrency(discount)} (${state.appliedPromo.code})`;
      } else {
        discountRow.style.display = "none";
      }
    }

    if (totalEl) totalEl.textContent = CineAPI.formatCurrency(total);

    if (confirmBtn) {
      confirmBtn.disabled = !(
        state.movie &&
        state.selectedCinema &&
        state.selectedDate &&
        state.selectedShowtime &&
        seatList.length > 0
      );
    }
  }

  function renderSelectedMovieBanner() {
    const slot = document.getElementById("selectedMovieSlot");
    if (!slot) return;
    if (!state.movie) {
      slot.innerHTML = `<p style="color:var(--lavender);font-size:0.9rem;">Select a currently playing movie below to reserve seats.</p>`;
      return;
    }

    const poster = CineAPI.getPosterUrl(state.movie);
    slot.innerHTML = `
      <div class="booking-movie-strip">
        <img class="booking-movie-thumb" src="${CineAPI.escapeHtml(poster)}" alt="${CineAPI.escapeHtml(state.movie.title)}"
          onerror="this.onerror=null;this.src='${CineAPI.POSTER_FALLBACK}'" />
        <div>
          <span class="badge badge-success" style="margin-bottom:6px;">Now Showing</span>
          <h3 style="font-family:var(--font-heading);font-size:1.15rem;">${CineAPI.escapeHtml(state.movie.title)}</h3>
          <div style="font-size:0.84rem;color:var(--lavender);margin-top:4px;">
            ${state.movie.releaseDate ? CineAPI.escapeHtml(CineAPI.formatDate(state.movie.releaseDate)) : ""}
            ${state.movie.runtime ? ` · ${CineAPI.formatRuntime(state.movie.runtime)}` : ""}
            ${state.movie.voteAverage ? ` · ★ ${state.movie.voteAverage}` : ""}
          </div>
          <a href="/pages/movie-details.html?id=${state.movie.id}" style="font-size:0.8rem;color:var(--cream);display:inline-block;margin-top:6px;">View Movie Details →</a>
        </div>
      </div>
    `;
  }

  async function loadCinemasForMovie(movieId) {
    const qs = movieId ? `?movieId=${encodeURIComponent(movieId)}` : "";
    const cinemaData = await CineAPI.apiRequest(`/api/bookings/cinemas${qs}`);

    if (movieId && !cinemaData.eligible) {
      return { eligible: false, cinemaData };
    }

    state.cinemas = cinemaData.cinemas || [];
    state.cities = cinemaData.cities || [];
    state.dates = cinemaData.dates || [];
    state.offers = cinemaData.offers || [];
    state.seatLayout = cinemaData.seatLayout || null;
    state.selectedCity = "all";
    state.selectedCinema = state.cinemas[0] || null;
    state.selectedShowtime = state.selectedCinema?.showtimes?.[0] || null;
    if (!state.selectedDate && state.dates.length > 0) {
      state.selectedDate = state.dates[0];
    }

    renderCityTabs();
    renderCinemas();
    renderDates();
    renderOffersHint();
    return { eligible: state.cinemas.length > 0, cinemaData };
  }

  async function initNowShowingPicker() {
    const pickerWrap = document.getElementById("moviePickerPanel");
    const pickerInput = document.getElementById("bookingMovieSearch");
    const pickerResults = document.getElementById("bookingMovieResults");
    if (!pickerWrap || !pickerResults) return;

    pickerWrap.style.display = "block";

    const renderOptions = (movies) => {
      if (!movies || movies.length === 0) {
        pickerResults.innerHTML = `<p style="color:var(--lavender);font-size:0.88rem;">No currently playing movies match your filter.</p>`;
        return;
      }
      pickerResults.innerHTML = movies
        .slice(0, 12)
        .map(
          (m) => `
            <button type="button" class="cinema-option ${state.movie?.id === m.id ? "selected" : ""}" data-pick-movie="${m.id}">
              <div class="cinema-name">${CineAPI.escapeHtml(m.title)}</div>
              <div class="cinema-meta">Released ${CineAPI.escapeHtml(CineAPI.formatDate(m.releaseDate))} · ★ ${m.voteAverage || "N/A"}</div>
            </button>
          `
        )
        .join("");

      pickerResults.querySelectorAll("[data-pick-movie]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const picked = state.nowShowingList.find((x) => String(x.id) === btn.dataset.pickMovie);
          if (!picked) return;
          state.movie = picked;
          state.selectedSeats.clear();
          state.appliedPromo = null;
          renderSelectedMovieBanner();
          renderOptions(
            pickerInput?.value.trim()
              ? state.nowShowingList.filter((m) =>
                  m.title.toLowerCase().includes(pickerInput.value.trim().toLowerCase())
                )
              : state.nowShowingList
          );
          window.history.replaceState({}, "", `/pages/booking.html?id=${picked.id}`);
          const { eligible, cinemaData } = await loadCinemasForMovie(picked.id);
          if (!eligible) {
            showUnavailableState({
              title: picked.title,
              message: cinemaData.eligibilityMessage,
              movieId: picked.id,
              bookingStatus: cinemaData.bookingStatus
            });
            return;
          }
          await loadSeatsForScreening();
          updateSummary();
        });
      });
    };

    try {
      const nowShowing = await CineAPI.apiRequest("/api/movies/now-showing?page=1&refresh=1");
      state.nowShowingList = nowShowing.results || [];
      if (state.nowShowingList.length === 0) {
        showUnavailableState({
          title: "No Movies Currently Showing",
          message: "There are currently no eligible theatrical releases with configured showtimes."
        });
        return;
      }
      renderOptions(state.nowShowingList);
    } catch (err) {
      if (err.code === "TMDB_NOT_CONFIGURED") {
        CineAPI.renderTmdbNotice(pickerResults, err.message);
      } else {
        pickerResults.innerHTML = `<p style="color:var(--danger);font-size:0.88rem;">${CineAPI.escapeHtml(err.message)}</p>`;
      }
    }

    if (pickerInput) {
      pickerInput.addEventListener("input", () => {
        const q = pickerInput.value.trim().toLowerCase();
        const filtered = q
          ? state.nowShowingList.filter((m) => m.title.toLowerCase().includes(q))
          : state.nowShowingList;
        renderOptions(filtered);
      });
    }
  }

  function renderCityTabs() {
    const cityWrap = document.getElementById("citySelector");
    if (!cityWrap) return;
    const allCities = ["all", ...state.cities];
    cityWrap.innerHTML = allCities
      .map(
        (c) => `
          <button type="button" class="tab-btn ${state.selectedCity === c ? "active" : ""}" data-city="${CineAPI.escapeHtml(c)}">
            ${c === "all" ? "All Cities" : CineAPI.escapeHtml(c)}
          </button>
        `
      )
      .join("");

    cityWrap.querySelectorAll("[data-city]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCity = btn.dataset.city;
        renderCityTabs();
        renderCinemas();
      });
    });
  }

  function renderCinemas() {
    const listEl = document.getElementById("cinemaList");
    if (!listEl) return;

    const filtered =
      state.selectedCity === "all"
        ? state.cinemas
        : state.cinemas.filter((c) => c.city === state.selectedCity);

    if (!state.selectedCinema || !filtered.some((c) => c.id === state.selectedCinema.id)) {
      state.selectedCinema = filtered[0] || null;
      state.selectedShowtime = state.selectedCinema?.showtimes?.[0] || null;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<p style="color:var(--lavender);font-size:0.88rem;">No cinemas available in this city.</p>`;
      renderShowtimes();
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (c) => `
          <button type="button" class="cinema-option ${state.selectedCinema?.id === c.id ? "selected" : ""}" data-cinema="${c.id}">
            <div class="cinema-name">${CineAPI.escapeHtml(c.name)}</div>
            <div class="cinema-meta">${CineAPI.escapeHtml(c.city)} · ${CineAPI.escapeHtml(c.screen)}</div>
            <div class="cinema-meta">${CineAPI.escapeHtml(c.address)}</div>
          </button>
        `
      )
      .join("");

    listEl.querySelectorAll("[data-cinema]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedCinema = state.cinemas.find((c) => c.id === btn.dataset.cinema) || null;
        state.selectedShowtime = state.selectedCinema?.showtimes?.[0] || null;
        state.selectedSeats.clear();
        state.appliedPromo = null;
        renderCinemas();
        renderShowtimes();
        loadSeatsForScreening();
        updateSummary();
      });
    });

    renderShowtimes();
  }

  function renderDates() {
    const wrap = document.getElementById("dateSelector");
    if (!wrap) return;
    if (!state.selectedDate && state.dates.length > 0) {
      state.selectedDate = state.dates[0];
    }

    wrap.innerHTML = state.dates
      .map((d, idx) => {
        const label = idx === 0 ? `Today (${CineAPI.formatDate(d)})` : CineAPI.formatDate(d);
        return `
          <button type="button" class="select-pill ${state.selectedDate === d ? "selected" : ""}" data-date="${d}">
            ${CineAPI.escapeHtml(label)}
          </button>
        `;
      })
      .join("");

    wrap.querySelectorAll("[data-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedDate = btn.dataset.date;
        state.selectedSeats.clear();
        state.appliedPromo = null;
        renderDates();
        loadSeatsForScreening();
        updateSummary();
      });
    });
  }

  function renderShowtimes() {
    const wrap = document.getElementById("showtimeSelector");
    if (!wrap) return;

    const times = state.selectedCinema?.showtimes || [];
    if (!times.includes(state.selectedShowtime)) {
      state.selectedShowtime = times[0] || null;
    }

    if (times.length === 0) {
      wrap.innerHTML = `<p style="color:var(--lavender);font-size:0.86rem;">No showtimes configured.</p>`;
      return;
    }

    wrap.innerHTML = times
      .map(
        (t) => `
          <button type="button" class="select-pill ${state.selectedShowtime === t ? "selected" : ""}" data-time="${CineAPI.escapeHtml(t)}">
            ${CineAPI.escapeHtml(t)}
          </button>
        `
      )
      .join("");

    wrap.querySelectorAll("[data-time]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedShowtime = btn.dataset.time;
        state.selectedSeats.clear();
        state.appliedPromo = null;
        renderShowtimes();
        loadSeatsForScreening();
        updateSummary();
      });
    });
  }

  async function loadSeatsForScreening() {
    const mapContainer = document.getElementById("seatMapContainer");
    const availEl = document.getElementById("seatsAvailabilityText");
    if (!mapContainer) return;

    if (!state.movie || !state.selectedCinema || !state.selectedDate || !state.selectedShowtime) {
      mapContainer.innerHTML = `<p style="color:var(--lavender);text-align:center;padding:24px;">Choose a Now Showing movie, cinema, date, and showtime to view seat availability.</p>`;
      return;
    }

    mapContainer.innerHTML = `<p style="color:var(--lavender);text-align:center;padding:24px;">Loading live seat availability...</p>`;

    try {
      const qs = new URLSearchParams({
        movieId: String(state.movie.id),
        cinemaId: state.selectedCinema.id,
        date: state.selectedDate,
        showtime: state.selectedShowtime
      });
      const data = await CineAPI.apiRequest(`/api/bookings/seats?${qs.toString()}`);
      state.occupiedSeats = new Set(data.occupiedSeats || []);
      state.rows = data.rows || [];
      state.convenienceFeePerSeat = data.convenienceFeePerSeat ?? 25;

      for (const code of [...state.selectedSeats.keys()]) {
        if (state.occupiedSeats.has(code)) {
          state.selectedSeats.delete(code);
        }
      }

      if (availEl) {
        availEl.textContent = `${data.availableCount} of ${data.totalSeats} seats available`;
      }
      renderSeatMap();
      updateSummary();
    } catch (err) {
      if (err.code === "MOVIE_NOT_BOOKABLE") {
        showUnavailableState({
          title: state.movie?.title,
          message: err.message,
          movieId: state.movie?.id,
          bookingStatus: err.data?.bookingStatus
        });
        return;
      }
      mapContainer.innerHTML = `<p style="color:var(--danger);text-align:center;padding:24px;">${CineAPI.escapeHtml(err.message)}</p>`;
    }
  }

  function renderSeatMap() {
    const container = document.getElementById("seatMapContainer");
    if (!container) return;

    const aisleAfter = state.seatLayout?.aisleAfterCol || 5;
    let lastTier = "";
    let html = "";

    for (const rowDef of state.rows) {
      if (rowDef.tier !== lastTier) {
        lastTier = rowDef.tier;
        html += `
          <div class="seat-tier-heading">
            <span>${CineAPI.escapeHtml(rowDef.tier)}</span>
            <span style="color:var(--cream);font-weight:700;">${CineAPI.formatCurrency(rowDef.price)}</span>
          </div>
        `;
      }

      html += `<div class="seat-row"><span class="seat-row-label">${rowDef.row}</span>`;
      for (let c = 1; c <= rowDef.cols; c++) {
        if (c === aisleAfter + 1 && rowDef.cols >= 10) {
          html += `<span class="seat-aisle" aria-hidden="true"></span>`;
        }
        const code = `${rowDef.row}${c}`;
        const isOccupied = state.occupiedSeats.has(code);
        const isSelected = state.selectedSeats.has(code);
        const isVip = rowDef.tier.toLowerCase().includes("vip");
        const cls = ["seat-btn", isVip ? "vip" : "", isOccupied ? "occupied" : "", isSelected ? "selected" : ""]
          .filter(Boolean)
          .join(" ");

        html += `
          <button
            type="button"
            class="${cls}"
            data-seat="${code}"
            data-tier="${CineAPI.escapeHtml(rowDef.tier)}"
            data-price="${rowDef.price}"
            ${isOccupied ? "disabled" : ""}
            aria-label="Seat ${code}, ${CineAPI.escapeHtml(rowDef.tier)}, ₹${rowDef.price}${isOccupied ? ", already booked" : ""}"
            aria-pressed="${isSelected}"
          >${c}</button>
        `;
      }
      html += `<span class="seat-row-label">${rowDef.row}</span></div>`;
    }

    container.innerHTML = html;

    container.querySelectorAll(".seat-btn:not(:disabled)").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.seat;
        const price = Number(btn.dataset.price);
        const tier = btn.dataset.tier;

        if (state.selectedSeats.has(code)) {
          state.selectedSeats.delete(code);
        } else {
          const max = state.seatLayout?.maxSeatsPerBooking || 10;
          if (state.selectedSeats.size >= max) {
            CineAPI.showToast(`Maximum ${max} seats allowed per booking.`, "error");
            return;
          }
          state.selectedSeats.set(code, { seat: code, tier, price });
        }

        if (state.appliedPromo) {
          state.appliedPromo = null;
          const promoMsg = document.getElementById("promoStatus");
          if (promoMsg) promoMsg.textContent = "Seat selection changed — re-apply promo code if needed.";
        }

        renderSeatMap();
        updateSummary();
      });
    });
  }

  async function handleApplyPromo() {
    const input = document.getElementById("promoInput");
    const statusEl = document.getElementById("promoStatus");
    const code = input?.value.trim().toUpperCase();
    if (!code) {
      CineAPI.showToast("Enter a promo code first.", "error");
      return;
    }

    const user = await CineAuth.initAuth();
    if (!user) {
      CineAPI.showToast("Please sign in to apply promo codes.", "error");
      return;
    }

    const subtotal = getSubtotal();
    if (subtotal <= 0) {
      CineAPI.showToast("Select your seats before applying a promo code.", "error");
      return;
    }

    try {
      const res = await CineAPI.apiRequest("/api/bookings/validate-promo", {
        method: "POST",
        body: { code, subtotal }
      });
      state.appliedPromo = { code: res.code, discount: res.discount, title: res.title };
      if (statusEl) {
        statusEl.style.color = "var(--success)";
        statusEl.textContent = res.message;
      }
      updateSummary();
      CineAPI.showToast(res.message, "success");
    } catch (err) {
      state.appliedPromo = null;
      if (statusEl) {
        statusEl.style.color = "var(--danger)";
        statusEl.textContent = err.message;
      }
      updateSummary();
    }
  }

  function renderConfirmationTicket(booking) {
    const workspace = document.getElementById("bookingWorkspace");
    const confirmWrap = document.getElementById("bookingConfirmation");
    if (workspace) workspace.style.display = "none";
    if (!confirmWrap) return;

    confirmWrap.style.display = "block";
    confirmWrap.innerHTML = `
      <div class="ticket-card">
        <span class="badge badge-success">Demonstration Booking Confirmed</span>
        <h2 style="font-family:var(--font-heading);font-size:1.7rem;margin-top:12px;">${CineAPI.escapeHtml(booking.movieTitle)}</h2>
        <div class="ticket-ref">${CineAPI.escapeHtml(booking.bookingRef)}</div>

        <div class="summary-line"><span>Cinema</span><strong>${CineAPI.escapeHtml(booking.cinemaName)} (${CineAPI.escapeHtml(booking.city)})</strong></div>
        <div class="summary-line"><span>Auditorium</span><strong>${CineAPI.escapeHtml(booking.screen)}</strong></div>
        <div class="summary-line"><span>Date &amp; Time</span><strong>${CineAPI.escapeHtml(CineAPI.formatDate(booking.date))} · ${CineAPI.escapeHtml(booking.showtime)}</strong></div>
        <div class="summary-line"><span>Seats</span><strong>${CineAPI.escapeHtml(booking.seats.join(", "))}</strong></div>
        <div class="summary-line"><span>Total Recorded</span><strong style="color:var(--cream);">${CineAPI.formatCurrency(booking.totalAmount)}</strong></div>

        <p style="font-size:0.82rem;color:var(--lavender);margin-top:16px;padding-top:14px;border-top:1px solid var(--border);">
          This is a demonstration booking stored in CineVerse MongoDB. No real-world payment or external theatre ticket was processed.
        </p>

        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px;">
          <a class="btn btn-primary" href="/pages/profile.html">View Booking History</a>
          <a class="btn btn-outline" href="/pages/movies.html?category=now-showing">Browse Now Showing</a>
        </div>
      </div>
    `;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleConfirmBooking() {
    const user = await CineAuth.initAuth();
    if (!user) {
      CineAPI.showToast("Please sign in to confirm your booking.", "error");
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      setTimeout(() => {
        window.location.href = `/pages/login.html?next=${next}`;
      }, 600);
      return;
    }

    const btn = document.getElementById("confirmBookingBtn");
    const seats = [...state.selectedSeats.keys()].sort();
    if (!state.movie || !state.selectedCinema || !state.selectedDate || !state.selectedShowtime || seats.length === 0) {
      CineAPI.showToast("Complete all booking selections first.", "error");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Confirming...";

    try {
      const data = await CineAPI.apiRequest("/api/bookings", {
        method: "POST",
        body: {
          movieId: state.movie.id,
          movieTitle: state.movie.title,
          moviePoster: state.movie.posterPath || null,
          cinemaId: state.selectedCinema.id,
          date: state.selectedDate,
          showtime: state.selectedShowtime,
          seats,
          promoCode: state.appliedPromo?.code || undefined
        }
      });

      CineAPI.showToast(`Booking confirmed! Reference: ${data.booking.bookingRef}`, "success");
      renderConfirmationTicket(data.booking);
    } catch (err) {
      CineAPI.showToast(err.message || "Booking failed.", "error");
      if (err.code === "MOVIE_NOT_BOOKABLE") {
        showUnavailableState({
          title: state.movie?.title,
          message: err.message,
          movieId: state.movie?.id,
          bookingStatus: err.data?.bookingStatus
        });
        return;
      }
      if (err.code === "SEATS_UNAVAILABLE" || err.status === 409) {
        await loadSeatsForScreening();
      }
      btn.disabled = false;
      btn.textContent = "Confirm Demo Booking";
    }
  }

  function renderOffersHint() {
    const slot = document.getElementById("availableOffersHint");
    if (!slot || !state.offers.length) return;
    slot.innerHTML =
      `<span style="font-size:0.78rem;color:var(--lavender);">Available codes: </span>` +
      state.offers
        .slice(0, 3)
        .map(
          (o) =>
            `<button type="button" class="badge badge-cream" style="cursor:pointer;margin:2px;" data-fill-code="${CineAPI.escapeHtml(o.code)}">${CineAPI.escapeHtml(o.code)}</button>`
        )
        .join(" ");

    slot.querySelectorAll("[data-fill-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = document.getElementById("promoInput");
        if (input) input.value = btn.dataset.fillCode;
      });
    });
  }

  async function initBookingPage() {
    await CineAuth.initAuth();

    const params = new URLSearchParams(window.location.search);
    const movieId = params.get("id");

    document.getElementById("applyPromoBtn")?.addEventListener("click", handleApplyPromo);
    document.getElementById("confirmBookingBtn")?.addEventListener("click", handleConfirmBooking);

    if (movieId && /^\d+$/.test(movieId)) {
      try {
        const [movie, cinemaResult] = await Promise.all([
          CineAPI.apiRequest(`/api/movies/${movieId}`),
          loadCinemasForMovie(movieId)
        ]);

        if (!movie.isBookable || !cinemaResult.eligible) {
          showUnavailableState({
            title: movie.title,
            message:
              movie.bookingStatus === "upcoming"
                ? `Coming Soon (${CineAPI.formatDate(movie.releaseDate)}). This movie is currently not available for theatrical booking.`
                : cinemaResult.cinemaData?.eligibilityMessage ||
                  movie.bookingMessage ||
                  "This movie is currently not available for theatrical booking.",
            movieId: movie.id,
            bookingStatus: movie.bookingStatus
          });
          return;
        }

        state.movie = movie;
        renderSelectedMovieBanner();
        await loadSeatsForScreening();
      } catch (err) {
        const slot = document.getElementById("selectedMovieSlot");
        if (err.code === "TMDB_NOT_CONFIGURED") {
          CineAPI.renderTmdbNotice(slot, err.message);
        } else {
          showUnavailableState({
            title: "Booking Unavailable",
            message: err.message
          });
        }
      }
    } else {
      try {
        await loadCinemasForMovie(null);
      } catch (err) {
        CineAPI.showToast(`Could not load cinemas: ${err.message}`, "error");
      }
      await initNowShowingPicker();
    }

    updateSummary();
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "booking") {
      initBookingPage();
    }
  });
})();
