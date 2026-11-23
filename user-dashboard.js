// ============================================================
//  CineVerse — user-dashboard.js
// ============================================================

// ── Auth Guard ────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  const user = requireAuth("index.html");
  if (!user) return;

  // Populate sidebar with real user data
  const initials = user.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
  document.getElementById("sidebarAvatar").textContent = initials;
  document.getElementById("sidebarName").textContent   = user.name;
  document.getElementById("sidebarEmail").textContent  = user.email;
  document.getElementById("topbarSub").textContent     = `Welcome back, ${user.name.split(" ")[0]}! Here's your activity.`;

  // Populate settings form
  const nameParts = user.name.split(" ");
  document.getElementById("settingsFirstName").value = nameParts[0] || "";
  document.getElementById("settingsLastName").value  = nameParts.slice(1).join(" ") || "";
  document.getElementById("settingsEmail").value     = user.email;

  // Init all sections
  renderUpcoming();
  renderRecommended();
  renderChart();
  renderBookings();
  renderWishlist();
  renderHistory();
  renderRewards();
  renderPointsLog();
  updateBadges();
});

// ── Mock Data ─────────────────────────────────────────────────
const GRADIENTS = {
  action:  "linear-gradient(135deg,#3a0d00,#1a0505)",
  horror:  "linear-gradient(135deg,#060606,#1a001a)",
  comedy:  "linear-gradient(135deg,#1a1200,#0a0800)",
  romance: "linear-gradient(135deg,#1a0010,#0a0008)",
  drama:   "linear-gradient(135deg,#001a1a,#00080a)",
};

const BOOKINGS = [
  { id: 1, title: "Steel Horizon",    emoji: "🚀", genre: "action",  time: "4:15 PM",  date: "Feb 26, 2025", seats: 2, price: 440, lang: "English", status: "upcoming", theatre: "PVR IMAX, Mumbai" },
  { id: 2, title: "Midnight Fire",    emoji: "🔥", genre: "action",  time: "9:15 PM",  date: "Feb 28, 2025", seats: 1, price: 200, lang: "Hindi",   status: "upcoming", theatre: "Cinepolis, Andheri" },
  { id: 3, title: "Eternal Bloom",    emoji: "🌸", genre: "romance", time: "7:00 PM",  date: "Mar 2, 2025",  seats: 2, price: 300, lang: "Hindi",   status: "upcoming", theatre: "INOX, BKC" },
  { id: 4, title: "Laughter League",  emoji: "😂", genre: "comedy",  time: "12:00 PM", date: "Feb 10, 2025", seats: 3, price: 360, lang: "Hindi",   status: "past",     theatre: "Regal Cinema, CST" },
  { id: 5, title: "Haunted Hollow",   emoji: "👻", genre: "horror",  time: "11:00 PM", date: "Jan 31, 2025", seats: 2, price: 300, lang: "Hindi",   status: "past",     theatre: "PVR Juhu" },
  { id: 6, title: "Thunder Protocol", emoji: "⚡", genre: "action",  time: "7:45 PM",  date: "Jan 18, 2025", seats: 1, price: 180, lang: "English", status: "past",     theatre: "IMAX Wadala" },
];

const WISHLIST_MOVIES = [
  { id: 0, title: "Midnight Fire",    emoji: "🔥", genre: "action",  price: 200 },
  { id: 3, title: "Thunder Protocol", emoji: "⚡", genre: "action",  price: 180 },
  { id: 4, title: "Café Amour",       emoji: "☕", genre: "romance", price: 130 },
  { id: 5, title: "Dark Descent",     emoji: "🕷️", genre: "horror",  price: 160 },
  { id: 9, title: "The Last Laugh",   emoji: "🤣", genre: "comedy",  price: 110 },
];

const HISTORY = [
  { title: "Laughter League",  emoji: "😂", genre: "comedy",  date: "Feb 10, 2025", rating: 4 },
  { title: "Haunted Hollow",   emoji: "👻", genre: "horror",  date: "Jan 31, 2025", rating: 3 },
  { title: "Thunder Protocol", emoji: "⚡", genre: "action",  date: "Jan 18, 2025", rating: 5 },
  { title: "Café Amour",       emoji: "☕", genre: "romance", date: "Dec 25, 2024", rating: 4 },
  { title: "Double Trouble",   emoji: "🎭", genre: "comedy",  date: "Dec 14, 2024", rating: 3 },
  { title: "Phantom's Veil",   emoji: "🌫️", genre: "horror",  date: "Nov 30, 2024", rating: 5 },
];

const RECOMMENDED = [
  { title: "Dark Descent",  emoji: "🕷️", genre: "horror",  price: 160, reason: "Based on your history" },
  { title: "Steel Horizon", emoji: "🚀", genre: "action",  price: 220, reason: "Trending near you" },
  { title: "Eternal Bloom", emoji: "🌸", genre: "romance", price: 150, reason: "Highly rated this week" },
];

const REWARDS = [
  { icon: "🎟️", name: "Free Ticket",       cost: "500 pts", available: true  },
  { icon: "🍿", name: "Free Popcorn",       cost: "150 pts", available: true  },
  { icon: "💳", name: "₹200 Cashback",      cost: "300 pts", available: true  },
  { icon: "👑", name: "VIP Lounge Access",  cost: "800 pts", available: false },
  { icon: "🎁", name: "Combo Meal Deal",    cost: "250 pts", available: true  },
  { icon: "🚀", name: "IMAX Upgrade",       cost: "600 pts", available: false },
];

const POINTS_LOG = [
  { action: "Booked Steel Horizon",    date: "Feb 24", pts: "+22 pts", type: "earn"  },
  { action: "Booked Midnight Fire",    date: "Feb 22", pts: "+20 pts", type: "earn"  },
  { action: "Redeemed Free Popcorn",   date: "Feb 20", pts: "-150 pts",type: "spend" },
  { action: "Booked Eternal Bloom",    date: "Feb 18", pts: "+15 pts", type: "earn"  },
  { action: "Bonus: Weekend Special",  date: "Feb 15", pts: "+50 pts", type: "earn"  },
  { action: "Booked Laughter League",  date: "Feb 10", pts: "+12 pts", type: "earn"  },
];

const SPENDING_DATA = [
  { month: "Sep", amount: 280 },
  { month: "Oct", amount: 440 },
  { month: "Nov", amount: 320 },
  { month: "Dec", amount: 600 },
  { month: "Jan", amount: 480 },
  { month: "Feb", amount: 940 },
];

// ── State ──────────────────────────────────────────────────────
let wishlist       = [...WISHLIST_MOVIES];
let userBookings   = [...BOOKINGS];
let bookingFilter  = "all";
let cancelTargetId = null;

// ── Tab Switching ─────────────────────────────────────────────
function switchTab(btn) {
  const tabId = btn.dataset.tab;
  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
  document.getElementById("tab-" + tabId).classList.add("active");

  const titles = {
    overview: ["Overview", "Welcome back! Here's your activity."],
    bookings: ["My Bookings", "All your current and past ticket bookings."],
    wishlist: ["Wishlist", "Movies you want to see next."],
    history:  ["Watch History", "Every movie you've seen on CineVerse."],
    rewards:  ["Rewards", "Your points and redeemable rewards."],
    settings: ["Settings", "Manage your profile and preferences."],
  };
  const [title, sub] = titles[tabId] || ["", ""];
  document.getElementById("topbarTitle").textContent = title;

  const user = getUser();
  if (tabId === "overview" && user) {
    document.getElementById("topbarSub").textContent = `Welcome back, ${user.name.split(" ")[0]}! Here's your activity.`;
  } else {
    document.getElementById("topbarSub").textContent = sub;
  }

  document.getElementById("sidebar").classList.remove("open");
}

function switchTabById(id) {
  const btn = document.querySelector(`[data-tab="${id}"]`);
  if (btn) switchTab(btn);
}

// ── Overview ──────────────────────────────────────────────────
function renderUpcoming() {
  const el  = document.getElementById("upcomingList");
  const ups = userBookings.filter(b => b.status === "upcoming").slice(0, 3);
  if (ups.length === 0) { el.innerHTML = emptyState("🎬", "No upcoming shows. Book one now!"); return; }
  el.innerHTML = ups.map(b => `
    <div class="show-item">
      <div class="show-emoji" style="background:${GRADIENTS[b.genre]}">${b.emoji}</div>
      <div class="show-details">
        <div class="show-title">${b.title}</div>
        <div class="show-meta">${b.date} · ${b.time} · ${b.seats} seat(s)</div>
      </div>
      <div class="show-price">₹${b.price}</div>
    </div>
  `).join("");
}

function renderRecommended() {
  const el = document.getElementById("recommendedList");
  el.innerHTML = RECOMMENDED.map(m => `
    <div class="show-item" style="cursor:pointer;" onclick="navigateTo('index.html')">
      <div class="show-emoji" style="background:${GRADIENTS[m.genre]}">${m.emoji}</div>
      <div class="show-details">
        <div class="show-title">${m.title}</div>
        <div class="show-meta">${m.reason}</div>
      </div>
      <div class="show-price">₹${m.price}</div>
    </div>
  `).join("");
}

function renderChart() {
  const chartEl  = document.getElementById("spendingChart");
  const labelsEl = document.getElementById("chartLabels");
  const max      = Math.max(...SPENDING_DATA.map(d => d.amount));
  chartEl.innerHTML  = SPENDING_DATA.map(d => {
    const pct = Math.round((d.amount / max) * 100);
    return `<div class="bar" style="height:${pct}%"><div class="bar-tooltip">₹${d.amount}</div></div>`;
  }).join("");
  labelsEl.innerHTML = SPENDING_DATA.map(d => `<div class="bar-label">${d.month}</div>`).join("");
}

// ── Bookings ──────────────────────────────────────────────────
function renderBookings() {
  const el = document.getElementById("bookingsList");
  let list = bookingFilter === "all" ? userBookings : userBookings.filter(b => b.status === bookingFilter);
  if (list.length === 0) { el.innerHTML = emptyState("🎟️", "No bookings found."); return; }
  el.innerHTML = list.map(b => `
    <div class="booking-card">
      <div class="booking-poster" style="background:${GRADIENTS[b.genre]}">${b.emoji}</div>
      <div class="booking-info">
        <div class="booking-title">${b.title}</div>
        <div class="booking-meta">
          📅 ${b.date} &nbsp;·&nbsp; 🕐 ${b.time}<br>
          🎭 ${b.theatre}<br>
          💺 ${b.seats} seat(s) &nbsp;·&nbsp; 🌐 ${b.lang}
        </div>
      </div>
      <div class="booking-right">
        <div class="booking-price">₹${b.price}</div>
        <div class="booking-status ${b.status === "upcoming" ? "status-upcoming" : "status-past"}">
          ${b.status === "upcoming" ? "Upcoming" : "Watched"}
        </div>
        ${b.status === "upcoming" ? `<button class="cancel-btn" onclick="askCancel(${b.id})">Cancel</button>` : ""}
      </div>
    </div>
  `).join("");
}

function filterBookings(btn, filter) {
  document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  bookingFilter = filter;
  renderBookings();
}

function askCancel(id) {
  cancelTargetId = id;
  document.getElementById("cancelOverlay").classList.add("open");
}

function confirmCancel() {
  userBookings = userBookings.filter(b => b.id !== cancelTargetId);
  document.getElementById("cancelOverlay").classList.remove("open");
  renderBookings();
  renderUpcoming();
  updateBadges();
  showToast("✅ Booking cancelled. Refund initiated.");
}

function closeCancelModal(e) {
  if (e.target.id === "cancelOverlay") document.getElementById("cancelOverlay").classList.remove("open");
}

// ── Wishlist ──────────────────────────────────────────────────
function renderWishlist() {
  const el = document.getElementById("wishlistGrid");
  if (wishlist.length === 0) {
    el.innerHTML = `<div class="empty-dash" style="grid-column:1/-1"><div class="empty-icon">❤️</div><p>Your wishlist is empty. Heart a movie to add it!</p></div>`;
    return;
  }
  el.innerHTML = wishlist.map(m => `
    <div class="wish-card">
      <div class="wish-poster" style="background:${GRADIENTS[m.genre]}">${m.emoji}</div>
      <div class="wish-body">
        <div class="wish-genre">${m.genre}</div>
        <div class="wish-title">${m.title}</div>
        <div class="wish-actions">
          <button class="wish-book" onclick="navigateTo('index.html')">Book</button>
          <button class="wish-remove" onclick="removeWishlist(${m.id})">✕</button>
        </div>
      </div>
    </div>
  `).join("");
}

function removeWishlist(id) {
  const movie = wishlist.find(m => m.id === id);
  wishlist = wishlist.filter(m => m.id !== id);
  renderWishlist();
  updateBadges();
  showToast(`Removed ${movie.title} from wishlist`);
}

function clearWishlist() {
  if (wishlist.length === 0) { showToast("Wishlist is already empty!"); return; }
  wishlist = [];
  renderWishlist();
  updateBadges();
  showToast("🗑️ Wishlist cleared");
}

// ── History ───────────────────────────────────────────────────
function renderHistory() {
  const el = document.getElementById("historyList");
  el.innerHTML = HISTORY.map((h, i) => `
    <div class="history-item">
      <div class="history-emoji">${h.emoji}</div>
      <div class="history-info">
        <div class="history-title">${h.title}</div>
        <div class="history-meta">${h.genre} · Watched on ${h.date}</div>
      </div>
      <div class="history-rating">
        ${[1,2,3,4,5].map(s => `
          <button class="star-btn ${s <= h.rating ? "lit" : ""}" onclick="rateMovie(${i}, ${s}, this)">★</button>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function rateMovie(index, rating, clickedBtn) {
  HISTORY[index].rating = rating;
  const allStars = clickedBtn.closest(".history-rating").querySelectorAll(".star-btn");
  allStars.forEach((s, i) => s.classList.toggle("lit", i < rating));
  showToast(`Rated ${HISTORY[index].title}: ${rating} ⭐`);
}

// ── Rewards ───────────────────────────────────────────────────
function renderRewards() {
  const el = document.getElementById("rewardsGrid");
  el.innerHTML = REWARDS.map(r => `
    <div class="reward-card">
      <div class="reward-icon">${r.icon}</div>
      <div class="reward-name">${r.name}</div>
      <div class="reward-cost">${r.cost}</div>
      <button class="reward-btn ${r.available ? "available" : "locked"}"
        onclick="${r.available ? `redeemReward('${r.name}')` : "showToast('🔒 Not enough points yet!')"}">
        ${r.available ? "Redeem" : "🔒 Locked"}
      </button>
    </div>
  `).join("");
}

function renderPointsLog() {
  const el = document.getElementById("pointsHistory");
  el.innerHTML = POINTS_LOG.map(p => `
    <div class="points-row">
      <div>
        <div style="font-size:.88rem;color:var(--light);font-weight:500">${p.action}</div>
        <div style="font-size:.72rem;color:var(--muted);margin-top:2px">${p.date}</div>
      </div>
      <div class="${p.type === "earn" ? "points-earn" : "points-spend"}">${p.pts}</div>
    </div>
  `).join("");
}

function redeemReward(name) {
  showToast(`🎉 "${name}" redeemed! Check your email.`);
}

// ── Badges ────────────────────────────────────────────────────
function updateBadges() {
  const upcomingCount = userBookings.filter(b => b.status === "upcoming").length;
  document.getElementById("bookingsBadge").textContent = upcomingCount;
  document.getElementById("wishlistBadge").textContent = wishlist.length;
  document.getElementById("statTickets").textContent   = upcomingCount;
}

// ── Settings ─────────────────────────────────────────────────
function saveProfile() {
  const user = getUser();
  if (!user) return;
  const firstName = document.getElementById("settingsFirstName").value.trim();
  const lastName  = document.getElementById("settingsLastName").value.trim();
  const email     = document.getElementById("settingsEmail").value.trim();
  user.name  = `${firstName} ${lastName}`.trim();
  user.email = email;
  setUser(user);
  document.getElementById("sidebarName").textContent = user.name;
  document.getElementById("sidebarEmail").textContent = user.email;
  showToast("✅ Profile updated successfully!");
}

function savePref(input, name) {
  showToast(`${name} turned ${input.checked ? "on" : "off"}`);
}

// ── Logout ────────────────────────────────────────────────────
function handleLogout() {
  authLogout("index.html");
}

// ── Mobile Sidebar ────────────────────────────────────────────
function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
}

// close sidebar when clicking outside on mobile
document.addEventListener("click", (e) => {
  const sidebar = document.getElementById("sidebar");
  const menuBtn = document.querySelector(".mobile-menu-btn");
  if (window.innerWidth <= 768 && sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== menuBtn)
    sidebar.classList.remove("open");
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.getElementById("cancelOverlay").classList.remove("open");
    document.getElementById("sidebar").classList.remove("open");
  }
});

// ── Toast ────────────────────────────────────────────────────
function showToast(msg) {
  const c     = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className   = "toast";
  toast.textContent = msg;
  c.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
}

// ── Helpers ──────────────────────────────────────────────────
function emptyState(icon, msg) {
  return `<div class="empty-dash"><div class="empty-icon">${icon}</div><p>${msg}</p></div>`;
}
