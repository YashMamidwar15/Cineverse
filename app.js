// ============================================================
//  CineVerse — app.js
//  All the interactivity lives here.
// ============================================================

const MOVIES = [
  { id: 0,  title: "Midnight Fire",         genre: "action",  emoji: "🔥", desc: "A mercenary on the run discovers a secret that could shake the world's power balance.", duration: "2h 18m", rating: "8.4", lang: "Hindi / English", price: 200, times: ["10:30 AM","1:45 PM","5:00 PM","9:15 PM"],   badge: "IMAX",  trending: true },
  { id: 1,  title: "Haunted Hollow",         genre: "horror",  emoji: "👻", desc: "A family moves into their dream home, only to realise the previous owners never truly left.", duration: "1h 52m", rating: "7.9", lang: "Hindi",           price: 150, times: ["11:00 AM","3:00 PM","7:30 PM","11:00 PM"], badge: "4K" },
  { id: 2,  title: "Laughter League",        genre: "comedy",  emoji: "😂", desc: "Five strangers accidentally form a cricket team and compete in the national championship.", duration: "2h 05m", rating: "8.1", lang: "Hindi",           price: 120, times: ["12:00 PM","4:00 PM","7:00 PM"],            badge: null },
  { id: 3,  title: "Thunder Protocol",       genre: "action",  emoji: "⚡", desc: "When a rogue AI goes sentient, only one disgraced engineer can shut it down from the inside.", duration: "2h 35m", rating: "8.7", lang: "English",         price: 180, times: ["11:30 AM","3:15 PM","7:45 PM"],            badge: "Dolby" },
  { id: 4,  title: "Café Amour",             genre: "romance", emoji: "☕", desc: "Two food critics, bitter rivals, fall hopelessly in love while judging the same contest.", duration: "1h 48m", rating: "7.6", lang: "Hindi",           price: 130, times: ["12:30 PM","4:30 PM","8:00 PM"],            badge: null },
  { id: 5,  title: "Dark Descent",           genre: "horror",  emoji: "🕷️", desc: "An archaeologist unearths an ancient evil buried beneath a remote mountain village.", duration: "2h 10m", rating: "8.0", lang: "English",         price: 160, times: ["1:00 PM","5:30 PM","9:00 PM","11:30 PM"],  badge: "4DX" },
  { id: 6,  title: "Double Trouble",         genre: "comedy",  emoji: "🎭", desc: "Identical twins separated at birth meet by accident and swap lives — with hilarious results.", duration: "1h 55m", rating: "7.4", lang: "Hindi",           price: 120, times: ["10:00 AM","2:00 PM","6:00 PM"],            badge: null },
  { id: 7,  title: "Eternal Bloom",          genre: "romance", emoji: "🌸", desc: "A time-traveller falls for someone across three different eras and must choose one lifetime.", duration: "2h 20m", rating: "8.3", lang: "Hindi / English", price: 150, times: ["11:00 AM","3:30 PM","7:00 PM"],            badge: null },
  { id: 8,  title: "Steel Horizon",          genre: "action",  emoji: "🚀", desc: "In 2087, a small crew aboard a damaged ship must stop an asteroid from hitting Earth.", duration: "2h 42m", rating: "9.0", lang: "English",         price: 220, times: ["12:00 PM","4:15 PM","8:30 PM"],            badge: "IMAX" },
  { id: 9,  title: "The Last Laugh",         genre: "comedy",  emoji: "🤣", desc: "A stand-up comedian's set goes viral for all the wrong reasons, turning his life upside down.", duration: "1h 42m", rating: "7.8", lang: "Hindi",           price: 110, times: ["10:30 AM","2:30 PM","6:30 PM"],            badge: null },
  { id: 10, title: "Phantom's Veil",         genre: "horror",  emoji: "🌫️", desc: "After a seance gone wrong, a group of friends must survive one terrifying night.", duration: "1h 58m", rating: "8.2", lang: "English",         price: 140, times: ["3:00 PM","7:00 PM","10:30 PM"],            badge: null },
  { id: 11, title: "First Love, Last Dance", genre: "romance", emoji: "💃", desc: "A classical dancer and a jazz musician fight their differences and find harmony in love.", duration: "2h 02m", rating: "7.5", lang: "Tamil / Hindi",   price: 130, times: ["11:30 AM","4:00 PM","8:00 PM"],            badge: null }
];

const COMING_SOON = [
  { id: 100, title: "Nova Protocol",   genre: "action", emoji: "🌌", desc: "A classified mission that changes everything.",  badge: "Apr 2025" },
  { id: 101, title: "The Pale Garden", genre: "horror", emoji: "🥀", desc: "A place no one should enter.",                  badge: "May 2025" },
  { id: 102, title: "Wedding Chaos",   genre: "comedy", emoji: "💍", desc: "One venue. Three couples. Absolute madness.",   badge: "Jun 2025" },
  { id: 103, title: "Dusk Empire",     genre: "drama",  emoji: "🌇", desc: "A dynasty crumbles, a family survives.",        badge: "Jul 2025" }
];

const GENRES = ["all", "action", "horror", "comedy", "romance", "drama"];

const GRADIENTS = {
  action:  "linear-gradient(135deg, #3a0d00, #1a0505)",
  horror:  "linear-gradient(135deg, #060606, #1a001a)",
  comedy:  "linear-gradient(135deg, #1a1200, #0a0800)",
  romance: "linear-gradient(135deg, #1a0010, #0a0008)",
  drama:   "linear-gradient(135deg, #001a1a, #00080a)"
};

// ── App State ──────────────────────────────────────────────────
let visibleMovies  = [...MOVIES];
let currentGenre   = "all";
let currentSearch  = "";
let cart           = [];
let wishlist       = [];
let currentBooking = null;
let selectedTime   = null;
let seatCount      = 1;

// ── DOM ────────────────────────────────────────────────────────
const navbar          = document.getElementById("navbar");
const mobileNav       = document.getElementById("mobileNav");
const hamburger       = document.getElementById("hamburger");
const searchInput     = document.getElementById("searchInput");
const citySelect      = document.getElementById("citySelect");
const langSelect      = document.getElementById("langSelect");
const searchBtn       = document.getElementById("searchBtn");
const sortSelect      = document.getElementById("sortSelect");
const genreFilters    = document.getElementById("genreFilters");
const moviesGrid      = document.getElementById("moviesGrid");
const comingSoonGrid  = document.getElementById("comingSoonGrid");
const emptyState      = document.getElementById("emptyState");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const seeAllBtn       = document.getElementById("seeAllBtn");
const cartCountEl     = document.getElementById("cartCount");
const cartBtn         = document.getElementById("cartBtn");
const wishlistCountEl = document.getElementById("wishlistCount");
const wishlistNavBtn  = document.getElementById("wishlistNavBtn");
const toastContainer  = document.getElementById("toastContainer");
const featuredBookBtn    = document.getElementById("featuredBookBtn");
const featuredTrailerBtn = document.getElementById("featuredTrailerBtn");
const bookingOverlay     = document.getElementById("bookingOverlay");
const bookingClose       = document.getElementById("bookingClose");
const modalEmoji         = document.getElementById("modalEmoji");
const modalPoster        = document.getElementById("modalPoster");
const modalGenre         = document.getElementById("modalGenre");
const modalTitle         = document.getElementById("modalTitle");
const modalDesc          = document.getElementById("modalDesc");
const modalDuration      = document.getElementById("modalDuration");
const modalRating        = document.getElementById("modalRating");
const modalLang          = document.getElementById("modalLang");
const timeSlots          = document.getElementById("timeSlots");
const modalPrice         = document.getElementById("modalPrice");
const confirmBookingBtn  = document.getElementById("confirmBookingBtn");
const seatMinusBtn       = document.getElementById("seatMinus");
const seatPlusBtn        = document.getElementById("seatPlus");
const seatCountEl        = document.getElementById("seatCount");
const cartOverlay        = document.getElementById("cartOverlay");
const cartClose          = document.getElementById("cartClose");
const cartItems          = document.getElementById("cartItems");
const cartFooter         = document.getElementById("cartFooter");
const cartTotalAmt       = document.getElementById("cartTotalAmount");
const checkoutBtn        = document.getElementById("checkoutBtn");
const clearCartBtn       = document.getElementById("clearCartBtn");
const wishlistOverlay    = document.getElementById("wishlistOverlay");
const wishlistClose      = document.getElementById("wishlistClose");
const wishlistItemsEl    = document.getElementById("wishlistItems");

// ── Navbar ─────────────────────────────────────────────────────
window.addEventListener("scroll", () => {
  navbar.classList.toggle("scrolled", window.scrollY > 60);
});

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-scroll]");
  if (!el) return;
  const section = document.getElementById(el.dataset.scroll);
  if (section) section.scrollIntoView({ behavior: "smooth" });
});

hamburger.addEventListener("click", () => mobileNav.classList.toggle("open"));

document.addEventListener("click", (e) => {
  if (!hamburger.contains(e.target) && !mobileNav.contains(e.target))
    mobileNav.classList.remove("open");
});

// ── Stats Counter ─────────────────────────────────────────────
function formatStat(val, target) {
  if (target >= 1000000) return (val / 1000000).toFixed(1) + "M";
  if (target >= 1000)    return Math.round(val / 1000) + "K+";
  if (target === 99)     return val + "%";
  return val + "+";
}

function animateStats() {
  const els = document.querySelectorAll(".stat-number[data-target]");
  els.forEach(el => {
    const target = parseInt(el.dataset.target);
    const steps  = 1800 / 16;
    const inc    = target / steps;
    let current  = 0;
    const timer  = setInterval(() => {
      current += inc;
      if (current >= target) { current = target; clearInterval(timer); }
      el.textContent = formatStat(Math.round(current), target);
    }, 16);
  });
}

const statsObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) { animateStats(); statsObserver.disconnect(); }
}, { threshold: 0.3 });
statsObserver.observe(document.querySelector(".stats-bar"));

// ── Toast ─────────────────────────────────────────────────────
function showToast(msg, type = "default") {
  const toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.textContent = msg;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity .3s";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ── Genre Filters ─────────────────────────────────────────────
function buildGenreFilters() {
  genreFilters.innerHTML = "";
  GENRES.forEach(genre => {
    const btn = document.createElement("button");
    btn.className = "genre-btn" + (genre === currentGenre ? " active" : "");
    btn.textContent = genre;
    btn.addEventListener("click", () => {
      currentGenre = genre;
      document.querySelectorAll(".genre-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      applyFilters();
    });
    genreFilters.appendChild(btn);
  });
}

// ── Filtering & Rendering ─────────────────────────────────────
function applyFilters() {
  let result = [...MOVIES];
  if (currentGenre !== "all") result = result.filter(m => m.genre === currentGenre);
  if (currentSearch.trim()) {
    const q = currentSearch.toLowerCase().trim();
    result = result.filter(m => m.title.toLowerCase().includes(q) || m.genre.includes(q) || m.lang.toLowerCase().includes(q));
  }
  const chosenLang = langSelect.value;
  if (chosenLang) result = result.filter(m => m.lang.includes(chosenLang));

  const sort = sortSelect.value;
  if (sort === "rating")     result.sort((a, b) => b.rating - a.rating);
  if (sort === "price-low")  result.sort((a, b) => a.price - b.price);
  if (sort === "price-high") result.sort((a, b) => b.price - a.price);
  if (sort === "az")         result.sort((a, b) => a.title.localeCompare(b.title));

  visibleMovies = result;
  renderMovies();
}

function renderMovies() {
  moviesGrid.innerHTML = "";
  if (visibleMovies.length === 0) { emptyState.style.display = "block"; return; }
  emptyState.style.display = "none";
  visibleMovies.forEach(movie => moviesGrid.appendChild(buildMovieCard(movie)));
}

function buildMovieCard(movie) {
  const isWishlisted = wishlist.includes(movie.id);
  const card = document.createElement("div");
  card.className = "movie-card";
  card.innerHTML = `
    <div class="poster" style="background: ${GRADIENTS[movie.genre] || "var(--dark3)"}">
      <span>${movie.emoji}</span>
      ${movie.badge ? `<div class="movie-badge">${movie.badge}</div>` : ""}
      <button class="wishlist-btn ${isWishlisted ? "liked" : ""}" title="Wishlist">${isWishlisted ? "❤️" : "🤍"}</button>
      <button class="remove-btn" title="Remove">✕</button>
    </div>
    <div class="card-body">
      <div class="card-genre">${movie.genre}</div>
      <div class="card-title">${movie.title}</div>
      <div class="card-meta">${movie.duration} · ${movie.lang}</div>
      <div class="card-footer">
        <div class="card-rating"><span class="stars">★★★★</span> ${movie.rating}</div>
        <div class="card-price">&#8377;${movie.price}</div>
      </div>
      <button class="book-btn">Book Now</button>
    </div>
  `;

  card.querySelector(".book-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    openBookingModal(movie);
  });

  card.querySelector(".wishlist-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleWishlist(movie, e.currentTarget);
  });

  card.querySelector(".remove-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    card.style.transition = "opacity .3s, transform .3s";
    card.style.opacity = "0";
    card.style.transform = "scale(.9)";
    setTimeout(() => {
      const i = MOVIES.findIndex(m => m.id === movie.id);
      if (i !== -1) MOVIES.splice(i, 1);
      applyFilters();
    }, 300);
    showToast("Removed from listings.");
  });

  return card;
}

// ── Coming Soon ───────────────────────────────────────────────
function renderComingSoon() {
  comingSoonGrid.innerHTML = "";
  COMING_SOON.forEach(movie => {
    const card = document.createElement("div");
    card.className = "movie-card";
    card.innerHTML = `
      <div class="poster" style="background: ${GRADIENTS[movie.genre] || "var(--dark3)"}">
        <span>${movie.emoji}</span>
        <div class="movie-badge">${movie.badge}</div>
      </div>
      <div class="card-body">
        <div class="card-genre">${movie.genre}</div>
        <div class="card-title">${movie.title}</div>
        <div class="card-meta" style="font-size: .78rem;">${movie.desc}</div>
        <button class="notify-btn">Notify Me 🔔</button>
      </div>
    `;
    card.querySelector(".notify-btn").addEventListener("click", (e) => {
      e.currentTarget.textContent = "You'll be notified!";
      e.currentTarget.disabled = true;
      showToast("We'll remind you about " + movie.title + "!", "success");
    });
    comingSoonGrid.appendChild(card);
  });
}

// ── Wishlist ──────────────────────────────────────────────────
function toggleWishlist(movie, btn) {
  const idx = wishlist.indexOf(movie.id);
  if (idx === -1) {
    wishlist.push(movie.id);
    btn.textContent = "❤️";
    btn.classList.add("liked");
    showToast(movie.title + " added to wishlist ❤️", "success");
  } else {
    wishlist.splice(idx, 1);
    btn.textContent = "🤍";
    btn.classList.remove("liked");
    showToast("Removed from wishlist.");
  }
  wishlistCountEl.textContent = wishlist.length;
}

function renderWishlist() {
  if (wishlist.length === 0) {
    wishlistItemsEl.innerHTML = `<p class="empty-cart">Nothing saved yet. Hit the 🤍 on any movie!</p>`;
    return;
  }
  wishlistItemsEl.innerHTML = "";
  wishlist.forEach(id => {
    const movie = MOVIES.find(m => m.id === id);
    if (!movie) return;
    const item = document.createElement("div");
    item.className = "wishlist-item";
    item.innerHTML = `
      <div class="wishlist-item-emoji">${movie.emoji}</div>
      <div class="wishlist-item-info">
        <div class="wishlist-item-title">${movie.title}</div>
        <div class="wishlist-item-genre">${movie.genre} · &#8377;${movie.price}</div>
      </div>
      <button class="wishlist-book-btn">Book</button>
    `;
    item.querySelector(".wishlist-book-btn").addEventListener("click", () => {
      closeModal(wishlistOverlay);
      openBookingModal(movie);
    });
    wishlistItemsEl.appendChild(item);
  });
}

wishlistNavBtn.addEventListener("click", () => { renderWishlist(); openModal(wishlistOverlay); });
wishlistClose.addEventListener("click",  () => closeModal(wishlistOverlay));
wishlistOverlay.addEventListener("click", (e) => { if (e.target === wishlistOverlay) closeModal(wishlistOverlay); });

// ── Booking Modal ─────────────────────────────────────────────
function openBookingModal(movie) {
  // Require login to book
  const user = getUser();
  if (!user) {
    showToast("⚠️ Please sign in to book tickets.");
    openAuthModal("signin");
    return;
  }

  currentBooking = movie;
  selectedTime   = null;
  seatCount      = 1;

  modalEmoji.textContent       = movie.emoji;
  modalPoster.style.background = GRADIENTS[movie.genre] || "var(--dark3)";
  modalGenre.textContent       = movie.genre.toUpperCase();
  modalTitle.textContent       = movie.title;
  modalDesc.textContent        = movie.desc;
  modalDuration.textContent    = movie.duration;
  modalRating.textContent      = "⭐ " + movie.rating;
  modalLang.textContent        = movie.lang;
  seatCountEl.textContent      = seatCount;
  updateModalPrice();

  timeSlots.innerHTML = "";
  movie.times.forEach(time => {
    const btn = document.createElement("button");
    btn.className = "time-slot";
    btn.textContent = time;
    btn.addEventListener("click", () => {
      selectedTime = time;
      document.querySelectorAll(".time-slot").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      updateModalPrice();
    });
    timeSlots.appendChild(btn);
  });
  openModal(bookingOverlay);
}

function updateModalPrice() {
  if (!currentBooking) return;
  modalPrice.innerHTML = "&#8377;" + (currentBooking.price * seatCount);
}

seatMinusBtn.addEventListener("click", () => {
  if (seatCount <= 1) return;
  seatCount--;
  seatCountEl.textContent = seatCount;
  updateModalPrice();
});

seatPlusBtn.addEventListener("click", () => {
  if (seatCount >= 10) { showToast("Max 10 seats per booking.", "error"); return; }
  seatCount++;
  seatCountEl.textContent = seatCount;
  updateModalPrice();
});

confirmBookingBtn.addEventListener("click", () => {
  if (!selectedTime) { showToast("Please pick a showtime first!", "error"); return; }
  cart.push({ movie: currentBooking, time: selectedTime, seats: seatCount, total: currentBooking.price * seatCount });
  cartCountEl.textContent = cart.length;
  closeModal(bookingOverlay);
  showToast("Booked! " + currentBooking.title + " @ " + selectedTime + " · " + seatCount + (seatCount > 1 ? " seats" : " seat"), "success");
});

bookingClose.addEventListener("click", () => closeModal(bookingOverlay));
bookingOverlay.addEventListener("click", (e) => { if (e.target === bookingOverlay) closeModal(bookingOverlay); });

// ── Featured Banner ───────────────────────────────────────────
const trendingMovie = MOVIES.find(m => m.trending) || MOVIES[0];
featuredBookBtn.addEventListener("click", () => openBookingModal(trendingMovie));
featuredTrailerBtn.addEventListener("click", () => showToast("Trailer coming soon! 🎬"));

// ── Cart ──────────────────────────────────────────────────────
function renderCart() {
  cartItems.innerHTML = "";
  if (cart.length === 0) {
    cartItems.innerHTML = `<p class="empty-cart">No bookings yet — pick a movie! 🎬</p>`;
    cartFooter.style.display = "none";
    return;
  }
  let total = 0;
  cart.forEach((item, idx) => {
    total += item.total;
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <div>
        <div class="cart-item-title">${item.movie.emoji} ${item.movie.title}</div>
        <div class="cart-item-meta">${item.time} · ${item.seats} seat${item.seats > 1 ? "s" : ""} · ${item.movie.lang}</div>
      </div>
      <div style="display: flex; align-items: center; gap: 6px;">
        <span class="cart-item-price">&#8377;${item.total}</span>
        <button class="cart-item-remove" data-idx="${idx}">✕</button>
      </div>
    `;
    row.querySelector(".cart-item-remove").addEventListener("click", () => {
      cart.splice(idx, 1);
      cartCountEl.textContent = cart.length;
      renderCart();
      showToast("Booking removed.");
    });
    cartItems.appendChild(row);
  });
  cartFooter.style.display = "block";
  cartTotalAmt.innerHTML = "&#8377;" + total;
}

cartBtn.addEventListener("click", () => { renderCart(); openModal(cartOverlay); });
cartClose.addEventListener("click", () => closeModal(cartOverlay));
cartOverlay.addEventListener("click", (e) => { if (e.target === cartOverlay) closeModal(cartOverlay); });

checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) return;
  const user = getUser();
  if (!user) { showToast("⚠️ Please sign in to checkout."); openAuthModal("signin"); return; }
  cart = [];
  cartCountEl.textContent = 0;
  closeModal(cartOverlay);
  showToast("Payment successful! Enjoy the show! 🎉", "success");
});

clearCartBtn.addEventListener("click", () => {
  cart = [];
  cartCountEl.textContent = 0;
  renderCart();
  showToast("Cart cleared.");
});

// ── Search ────────────────────────────────────────────────────
searchInput.addEventListener("input", () => { currentSearch = searchInput.value; applyFilters(); });
searchBtn.addEventListener("click", () => {
  currentSearch = searchInput.value;
  applyFilters();
  document.getElementById("movies").scrollIntoView({ behavior: "smooth" });
});
searchInput.addEventListener("keydown", (e) => { if (e.key === "Enter") searchBtn.click(); });
sortSelect.addEventListener("change", applyFilters);
langSelect.addEventListener("change", applyFilters);

clearFiltersBtn.addEventListener("click", () => {
  currentSearch = ""; currentGenre = "all";
  searchInput.value = ""; langSelect.value = ""; sortSelect.value = "default";
  buildGenreFilters(); applyFilters();
});

seeAllBtn.addEventListener("click", () => {
  currentSearch = ""; currentGenre = "all";
  searchInput.value = ""; sortSelect.value = "default";
  buildGenreFilters(); applyFilters();
  showToast("Showing all movies.");
});

// ── Modals ────────────────────────────────────────────────────
function openModal(overlay) {
  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeModal(overlay) {
  overlay.classList.remove("open");
  document.body.style.overflow = "";
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  [bookingOverlay, cartOverlay, wishlistOverlay].forEach(o => closeModal(o));
});

// "/" to jump to search
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== searchInput) {
    e.preventDefault();
    searchInput.focus();
    searchInput.scrollIntoView({ behavior: "smooth" });
  }
});

// ── Back to top ───────────────────────────────────────────────
const scrollTopBtn = document.createElement("button");
scrollTopBtn.textContent = "↑";
scrollTopBtn.title = "Back to top";
Object.assign(scrollTopBtn.style, {
  position: "fixed", bottom: "28px", left: "28px",
  background: "var(--dark3)", border: "1px solid rgba(255,255,255,.12)",
  color: "var(--light)", width: "40px", height: "40px", borderRadius: "50%",
  cursor: "pointer", fontSize: "1rem", zIndex: "99",
  opacity: "0", transition: "opacity .3s", fontFamily: "DM Sans, sans-serif"
});
document.body.appendChild(scrollTopBtn);
window.addEventListener("scroll", () => {
  const show = window.scrollY > 400;
  scrollTopBtn.style.opacity = show ? "1" : "0";
  scrollTopBtn.style.pointerEvents = show ? "auto" : "none";
});
scrollTopBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// ── Init ──────────────────────────────────────────────────────
function init() {
  buildGenreFilters();
  applyFilters();
  renderComingSoon();
}

init();
