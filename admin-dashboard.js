// ============================================================
//  CineVerse — admin-dashboard.js
// ============================================================

const GRADIENTS = {
  action: "linear-gradient(135deg,#3a0d00,#1a0505)",
  horror: "linear-gradient(135deg,#060606,#1a001a)",
  comedy: "linear-gradient(135deg,#1a1200,#0a0800)",
  romance: "linear-gradient(135deg,#1a0010,#0a0008)",
  drama: "linear-gradient(135deg,#001a1a,#00080a)",
};

let MOVIES = [
  { id: 0, title: "Midnight Fire", genre: "action", emoji: "🔥", price: 200, duration: "2h 18m", rating: "8.4", lang: "Hindi / English", badge: "IMAX", times: ["10:30 AM", "1:45 PM", "5:00 PM", "9:15 PM"], status: "active" },
  { id: 1, title: "Haunted Hollow", genre: "horror", emoji: "👻", price: 150, duration: "1h 52m", rating: "7.9", lang: "Hindi", badge: "4K", times: ["11:00 AM", "3:00 PM", "7:30 PM", "11:00 PM"], status: "active" },
  { id: 2, title: "Laughter League", genre: "comedy", emoji: "😂", price: 120, duration: "2h 05m", rating: "8.1", lang: "Hindi", badge: null, times: ["12:00 PM", "4:00 PM", "7:00 PM"], status: "active" },
  { id: 3, title: "Thunder Protocol", genre: "action", emoji: "⚡", price: 180, duration: "2h 35m", rating: "8.7", lang: "English", badge: "Dolby", times: ["11:30 AM", "3:15 PM", "7:45 PM"], status: "active" },
  { id: 4, title: "Café Amour", genre: "romance", emoji: "☕", price: 130, duration: "1h 48m", rating: "7.6", lang: "Hindi", badge: null, times: ["12:30 PM", "4:30 PM", "8:00 PM"], status: "active" },
  { id: 5, title: "Dark Descent", genre: "horror", emoji: "🕷️", price: 160, duration: "2h 10m", rating: "8.0", lang: "English", badge: "4DX", times: ["1:00 PM", "5:30 PM", "9:00 PM", "11:30 PM"], status: "active" },
  { id: 6, title: "Double Trouble", genre: "comedy", emoji: "🎭", price: 120, duration: "1h 55m", rating: "7.4", lang: "Hindi", badge: null, times: ["10:00 AM", "2:00 PM", "6:00 PM"], status: "active" },
  { id: 7, title: "Eternal Bloom", genre: "romance", emoji: "🌸", price: 150, duration: "2h 20m", rating: "8.3", lang: "Hindi / English", badge: null, times: ["11:00 AM", "3:30 PM", "7:00 PM"], status: "active" },
  { id: 8, title: "Steel Horizon", genre: "action", emoji: "🚀", price: 220, duration: "2h 42m", rating: "9.0", lang: "English", badge: "IMAX", times: ["12:00 PM", "4:15 PM", "8:30 PM"], status: "active" },
  { id: 9, title: "The Last Laugh", genre: "comedy", emoji: "🤣", price: 110, duration: "1h 42m", rating: "7.8", lang: "Hindi", badge: null, times: ["10:30 AM", "2:30 PM", "6:30 PM"], status: "active" },
  { id: 10, title: "Phantom's Veil", genre: "horror", emoji: "🌫️", price: 140, duration: "1h 58m", rating: "8.2", lang: "English", badge: null, times: ["3:00 PM", "7:00 PM", "10:30 PM"], status: "inactive" },
  { id: 11, title: "First Love, Last Dance", genre: "romance", emoji: "💃", price: 130, duration: "2h 02m", rating: "7.5", lang: "Tamil / Hindi", badge: null, times: ["11:30 AM", "4:00 PM", "8:00 PM"], status: "active" },
];

let ALL_BOOKINGS = [
  { id: "CV10045", user: "Rohan Kumar", movie: "Steel Horizon", seats: 2, price: 440, date: "Feb 24", status: "confirmed", city: "Mumbai" },
  { id: "CV10044", user: "Priya Sharma", movie: "Midnight Fire", seats: 1, price: 200, date: "Feb 24", status: "confirmed", city: "Delhi" },
  { id: "CV10043", user: "Arjun Mehta", movie: "Eternal Bloom", seats: 2, price: 300, date: "Feb 23", status: "pending", city: "Bangalore" },
  { id: "CV10042", user: "Sneha Reddy", movie: "Café Amour", seats: 3, price: 390, date: "Feb 23", status: "confirmed", city: "Hyderabad" },
  { id: "CV10041", user: "Dev Anand", movie: "Laughter League", seats: 4, price: 480, date: "Feb 22", status: "cancelled", city: "Chennai" },
  { id: "CV10040", user: "Kavya Nair", movie: "Dark Descent", seats: 2, price: 320, date: "Feb 22", status: "confirmed", city: "Mumbai" },
  { id: "CV10039", user: "Ravi Krishnan", movie: "Thunder Protocol", seats: 1, price: 180, date: "Feb 21", status: "pending", city: "Pune" },
  { id: "CV10038", user: "Ananya Iyer", movie: "Haunted Hollow", seats: 2, price: 300, date: "Feb 21", status: "confirmed", city: "Mumbai" },
  { id: "CV10037", user: "Vikram Singh", movie: "Steel Horizon", seats: 3, price: 660, date: "Feb 20", status: "confirmed", city: "Delhi" },
  { id: "CV10036", user: "Meera Patel", movie: "Phantom's Veil", seats: 1, price: 140, date: "Feb 20", status: "cancelled", city: "Bangalore" },
];

let ALL_USERS = [
  { id: "U001", name: "Rohan Kumar", email: "rohan@email.com", joined: "Jan 2025", bookings: 8, spent: "₹2,140", status: "active" },
  { id: "U002", name: "Priya Sharma", email: "priya@email.com", joined: "Feb 2025", bookings: 5, spent: "₹1,080", status: "active" },
  { id: "U003", name: "Arjun Mehta", email: "arjun@email.com", joined: "Nov 2024", bookings: 12, spent: "₹3,400", status: "active" },
  { id: "U004", name: "Sneha Reddy", email: "sneha@email.com", joined: "Dec 2024", bookings: 3, spent: "₹780", status: "active" },
  { id: "U005", name: "Dev Anand", email: "dev@email.com", joined: "Oct 2024", bookings: 0, spent: "₹0", status: "inactive" },
  { id: "U006", name: "Kavya Nair", email: "kavya@email.com", joined: "Jan 2025", bookings: 7, spent: "₹1,920", status: "active" },
  { id: "U007", name: "Ravi Krishnan", email: "ravi@email.com", joined: "Sep 2024", bookings: 15, spent: "₹4,200", status: "active" },
  { id: "U008", name: "Ananya Iyer", email: "ananya@email.com", joined: "Feb 2025", bookings: 2, spent: "₹600", status: "active" },
  { id: "U009", name: "Vikram Singh", email: "vikram@email.com", joined: "Aug 2024", bookings: 20, spent: "₹6,800", status: "banned" },
];

let OFFERS = [
  { id: 1, title: "First Booking Free", code: "FIRST100", discount: "100%", expiry: "Mar 31, 2025", uses: 842, status: "active" },
  { id: 2, title: "Couple Special", code: "COUPLE100", discount: "₹100", expiry: "Mar 15, 2025", uses: 1204, status: "active" },
  { id: 3, title: "Late Night Deal", code: "NIGHT20", discount: "20%", expiry: "Apr 30, 2025", uses: 389, status: "active" },
  { id: 4, title: "Student Discount", code: "STUDENT25", discount: "25%", expiry: "May 31, 2025", uses: 674, status: "active" },
  { id: 5, title: "Old Diwali Offer", code: "DIWALI50", discount: "50%", expiry: "Nov 5, 2024", uses: 2800, status: "expired" },
];

const REVENUE_DATA = [
  { month: "Sep", amount: 68400 },
  { month: "Oct", amount: 94200 },
  { month: "Nov", amount: 82000 },
  { month: "Dec", amount: 148600 },
  { month: "Jan", amount: 112400 },
  { month: "Feb", amount: 142800 },
];

const GENRE_REVENUE = [
  { name: "Action", amount: "₹3,24,000", pct: 100 },
  { name: "Horror", amount: "₹1,88,200", pct: 58 },
  { name: "Comedy", amount: "₹1,42,600", pct: 44 },
  { name: "Romance", amount: "₹1,12,400", pct: 35 },
  { name: "Drama", amount: "₹74,400", pct: 23 },
];

const CITY_REVENUE = [
  { name: "Mumbai", amount: "₹2,42,000", pct: 100 },
  { name: "Delhi", amount: "₹1,82,400", pct: 75 },
  { name: "Bangalore", amount: "₹1,24,800", pct: 52 },
  { name: "Hyderabad", amount: "₹96,200", pct: 40 },
  { name: "Chennai", amount: "₹68,400", pct: 28 },
  { name: "Pune", amount: "₹48,800", pct: 20 },
];

const TRANSACTIONS = [
  { id: "TXN9982", user: "Vikram Singh", movie: "Steel Horizon", amount: "₹660", date: "Feb 20", method: "UPI", status: "success" },
  { id: "TXN9981", user: "Rohan Kumar", movie: "Steel Horizon", amount: "₹440", date: "Feb 20", method: "Card", status: "success" },
  { id: "TXN9980", user: "Sneha Reddy", movie: "Café Amour", amount: "₹390", date: "Feb 20", method: "Wallet", status: "success" },
  { id: "TXN9979", user: "Dev Anand", movie: "Laughter League", amount: "₹480", date: "Feb 20", method: "UPI", status: "refunded" },
  { id: "TXN9978", user: "Kavya Nair", movie: "Dark Descent", amount: "₹320", date: "Feb 20", method: "Card", status: "success" },
  { id: "TXN9977", user: "Priya Sharma", movie: "Midnight Fire", amount: "₹200", date: "Feb 20", method: "Net Banking", status: "success" },
];

// ── State ──────────────────────────────────────────────────────
let movieSearch = "";
let bookingSearch = "";
let bookingStatus = "all";
let userSearch = "";
let userStatus = "all";
let deleteTarget = null;
let deleteType = "";
let editMovieId = null;

// ── Init ──────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  renderOverview();
  renderMoviesTable();
  renderBookingsTable();
  renderUsersTable();
  renderRevenueTab();
  renderOffersTable();
});

// ── Tab Switching ─────────────────────────────────────────────
function switchTab(btn) {
  const tabId = btn.dataset.tab;
  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
  document.getElementById("tab-" + tabId).classList.add("active");

  const titles = {
    overview: ["Dashboard", ""],
    movies: ["Movies", "Add, edit, or remove movies from the listings."],
    bookings: ["Bookings", "All customer ticket bookings and their statuses."],
    users: ["Users", "Manage all registered users."],
    revenue: ["Revenue", "Financial overview and transaction history."],
    offers: ["Offers", "Create and manage discount codes."],
    settings: ["Settings", "Platform-wide settings and configuration."],
  };
  const [title, sub] = titles[tabId] || ["", ""];
  document.getElementById("topbarTitle").textContent = title;
  if (sub) document.getElementById("topbarSub").textContent = sub;
  document.getElementById("sidebar").classList.remove("open");
}

function switchTabByName(name) {
  const btn = document.querySelector(`[data-tab="${name}"]`);
  if (btn) switchTab(btn);
}

// ── Overview ──────────────────────────────────────────────────
function renderOverview() {
  renderRevenueChart();
  renderTopMovies();
  renderRecentBookings();
  document.getElementById("totalMoviesStat").textContent = MOVIES.length;
  document.getElementById("moviesCountBadge").textContent = MOVIES.length;
}

function renderRevenueChart() {
  const chartEl = document.getElementById("revenueChart");
  const labelsEl = document.getElementById("revenueLabels");
  const max = Math.max(...REVENUE_DATA.map(d => d.amount));
  chartEl.innerHTML = REVENUE_DATA.map(d => {
    const pct = Math.round((d.amount / max) * 100);
    return `<div class="bar" style="height:${pct}%"><div class="bar-tooltip">₹${(d.amount / 1000).toFixed(0)}K</div></div>`;
  }).join("");
  labelsEl.innerHTML = REVENUE_DATA.map(d => `<div class="bar-label">${d.month}</div>`).join("");
}

function renderTopMovies() {
  const el = document.getElementById("topMoviesList");
  const top = [
    { emoji: "🚀", title: "Steel Horizon", genre: "action", revenue: "₹1,82,600", tickets: 830 },
    { emoji: "🔥", title: "Midnight Fire", genre: "action", revenue: "₹1,24,800", tickets: 624 },
    { emoji: "⚡", title: "Thunder Protocol", genre: "action", revenue: "₹98,400", tickets: 547 },
    { emoji: "😂", title: "Laughter League", genre: "comedy", revenue: "₹86,400", tickets: 720 },
    { emoji: "🌸", title: "Eternal Bloom", genre: "romance", revenue: "₹72,000", tickets: 480 },
  ];
  el.innerHTML = top.map((m, i) => `
    <div class="top-movie-row">
      <div class="top-rank ${i === 0 ? "gold-rank" : ""}">${i + 1}</div>
      <div class="top-emoji">${m.emoji}</div>
      <div class="top-info"><div class="top-title">${m.title}</div><div class="top-genre">${m.genre}</div></div>
      <div class="top-stats"><div class="top-revenue">${m.revenue}</div><div class="top-tickets">${m.tickets} tickets</div></div>
    </div>
  `).join("");
}

function renderRecentBookings() {
  const el = document.getElementById("recentBookingsTable");
  const recent = ALL_BOOKINGS.slice(0, 6);
  el.innerHTML = `
    <table class="data-table">
      <thead><tr>
        <th>Booking ID</th><th>Customer</th><th>Movie</th><th>Amount</th><th>Date</th><th>Status</th>
      </tr></thead>
      <tbody>
        ${recent.map(b => `
          <tr>
            <td style="font-size:.8rem;color:var(--muted);font-family:monospace">${b.id}</td>
            <td style="font-weight:600">${b.user}</td>
            <td>${b.movie}</td>
            <td style="color:var(--gold);font-weight:700">₹${b.price}</td>
            <td style="color:var(--muted)">${b.date}</td>
            <td><span class="badge ${statusBadgeClass(b.status)}">${b.status}</span></td>
          </tr>
        `).join("")}
      </tbody>
    </table>`;
}

// ── Movies Table ──────────────────────────────────────────────
function renderMoviesTable() {
  const el = document.getElementById("moviesTable");
  const list = MOVIES.filter(m => m.title.toLowerCase().includes(movieSearch.toLowerCase()));
  if (list.length === 0) { el.innerHTML = emptyState("🎬", "No movies match your search."); return; }
  el.innerHTML = `
    <table class="data-table">
      <thead><tr>
        <th></th><th>Title</th><th>Genre</th><th>Price</th><th>Rating</th>
        <th>Language</th><th>Badge</th><th>Status</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${list.map(m => `
          <tr>
            <td class="table-emoji">${m.emoji}</td>
            <td style="font-weight:700;color:#fff">${m.title}</td>
            <td><span class="badge ${genreBadgeClass(m.genre)}">${m.genre}</span></td>
            <td style="color:var(--gold);font-weight:700">₹${m.price}</td>
            <td>⭐ ${m.rating}</td>
            <td style="color:var(--muted);font-size:.82rem">${m.lang}</td>
            <td>${m.badge ? `<span class="badge badge-blue">${m.badge}</span>` : "<span style='color:var(--muted)'>—</span>"}</td>
            <td><span class="badge ${m.status === 'active' ? 'badge-green' : 'badge-muted'}">${m.status}</span></td>
            <td>
              <div class="action-btns">
                <button class="tbl-btn" onclick="editMovie(${m.id})">✏️ Edit</button>
                <button class="tbl-btn" onclick="toggleMovieStatus(${m.id})">${m.status === 'active' ? '⏸ Pause' : '▶ Enable'}</button>
                <button class="tbl-btn danger" onclick="askDelete('movie', ${m.id}, '${m.title.replace(/'/g, "\\'")}')">🗑️</button>
              </div>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>`;
}

function filterMoviesAdmin(val) { movieSearch = val; renderMoviesTable(); }

function toggleMovieStatus(id) {
  const m = MOVIES.find(x => x.id === id);
  m.status = m.status === "active" ? "inactive" : "active";
  renderMoviesTable();
  showToast(`${m.title} is now ${m.status}`);
}

function openAddMovie() {
  editMovieId = null;
  document.getElementById("movieModalTitle").textContent = "Add New Movie";
  ["mTitle", "mDesc", "mDuration", "mLang", "mBadge", "mTimes"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("mPrice").value = "";
  document.getElementById("mGenre").value = "action";
  document.getElementById("movieOverlay").classList.add("open");
}

function editMovie(id) {
  const m = MOVIES.find(x => x.id === id);
  editMovieId = id;
  document.getElementById("movieModalTitle").textContent = "Edit Movie";
  document.getElementById("mTitle").value = m.title;
  document.getElementById("mGenre").value = m.genre;
  document.getElementById("mDesc").value = m.desc || "";
  document.getElementById("mDuration").value = m.duration;
  document.getElementById("mPrice").value = m.price;
  document.getElementById("mLang").value = m.lang;
  document.getElementById("mBadge").value = m.badge || "";
  document.getElementById("mTimes").value = m.times.join(", ");
  document.getElementById("movieOverlay").classList.add("open");
}

function saveMovie() {
  const title = document.getElementById("mTitle").value.trim();
  const genre = document.getElementById("mGenre").value;
  const desc = document.getElementById("mDesc").value.trim();
  const duration = document.getElementById("mDuration").value.trim();
  const price = parseInt(document.getElementById("mPrice").value);
  const lang = document.getElementById("mLang").value.trim();
  const badge = document.getElementById("mBadge").value.trim() || null;
  const times = document.getElementById("mTimes").value.split(",").map(t => t.trim()).filter(Boolean);

  if (!title || !duration || !price || !lang) { showToast("⚠️ Please fill in all required fields."); return; }

  if (editMovieId !== null) {
    const idx = MOVIES.findIndex(m => m.id === editMovieId);
    MOVIES[idx] = { ...MOVIES[idx], title, genre, desc, duration, price, lang, badge, times };
    showToast(`✅ "${title}" updated!`);
  } else {
    const newId = Math.max(...MOVIES.map(m => m.id)) + 1;
    const emojis = { action: "⚡", horror: "💀", comedy: "😂", romance: "💕", drama: "🎭" };
    MOVIES.push({ id: newId, title, genre, emoji: emojis[genre] || "🎬", desc, duration, price, lang, badge, times, rating: "—", status: "active" });
    showToast(`✅ "${title}" added to listings!`);
  }

  closeMovieModal();
  renderMoviesTable();
  document.getElementById("moviesCountBadge").textContent = MOVIES.length;
  document.getElementById("totalMoviesStat").textContent = MOVIES.length;
}

function closeMovieModal() {
  document.getElementById("movieOverlay").classList.remove("open");
}

// ── Delete ────────────────────────────────────────────────────
function askDelete(type, id, name) {
  deleteTarget = id; deleteType = type;
  document.getElementById("deleteConfirmTitle").textContent = `Delete ${type === "movie" ? "Movie" : "Offer"}?`;
  document.getElementById("deleteConfirmDesc").textContent = `"${name}" will be permanently removed.`;
  document.getElementById("deleteOverlay").classList.add("open");
}

function confirmDelete() {
  if (deleteType === "movie") MOVIES = MOVIES.filter(m => m.id !== deleteTarget), renderMoviesTable();
  if (deleteType === "offer") OFFERS = OFFERS.filter(o => o.id !== deleteTarget), renderOffersTable();
  document.getElementById("deleteOverlay").classList.remove("open");
  showToast("🗑️ Deleted successfully.");
}

// ── Bookings Table ────────────────────────────────────────────
function renderBookingsTable() {
  const el = document.getElementById("bookingsTable");
  let list = ALL_BOOKINGS.filter(b => {
    const matchSearch = b.user.toLowerCase().includes(bookingSearch.toLowerCase())
      || b.movie.toLowerCase().includes(bookingSearch.toLowerCase())
      || b.id.toLowerCase().includes(bookingSearch.toLowerCase());
    const matchStatus = bookingStatus === "all" || b.status === bookingStatus;
    return matchSearch && matchStatus;
  });
  if (list.length === 0) { el.innerHTML = emptyState("🎟️", "No bookings match your filters."); return; }
  el.innerHTML = `
    <table class="data-table">
      <thead><tr>
        <th>ID</th><th>Customer</th><th>Movie</th><th>Seats</th>
        <th>Amount</th><th>City</th><th>Date</th><th>Status</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${list.map(b => `
          <tr>
            <td style="font-size:.78rem;color:var(--muted);font-family:monospace">${b.id}</td>
            <td style="font-weight:600">${b.user}</td>
            <td>${b.movie}</td>
            <td style="text-align:center">${b.seats}</td>
            <td style="color:var(--gold);font-weight:700">₹${b.price}</td>
            <td style="color:var(--muted)">${b.city}</td>
            <td style="color:var(--muted)">${b.date}</td>
            <td><span class="badge ${statusBadgeClass(b.status)}">${b.status}</span></td>
            <td>
              <div class="action-btns">
                ${b.status === "pending" ? `<button class="tbl-btn" onclick="approveBooking('${b.id}')">✅ Approve</button>` : ""}
                ${b.status !== "cancelled" ? `<button class="tbl-btn danger" onclick="cancelBooking('${b.id}')">Cancel</button>` : ""}
              </div>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>`;
}

function filterBookingsAdmin(val) { bookingSearch = val; renderBookingsTable(); }
function filterBookingsByStatus(val) { bookingStatus = val; renderBookingsTable(); }

function approveBooking(id) {
  const b = ALL_BOOKINGS.find(x => x.id === id);
  b.status = "confirmed";
  renderBookingsTable();
  showToast(`✅ Booking ${id} approved`);
  document.getElementById("newBookingsBadge").textContent = ALL_BOOKINGS.filter(b => b.status === "pending").length;
}

function cancelBooking(id) {
  const b = ALL_BOOKINGS.find(x => x.id === id);
  b.status = "cancelled";
  renderBookingsTable();
  showToast(`Booking ${id} cancelled`);
}

// ── Users Table ───────────────────────────────────────────────
function renderUsersTable() {
  const el = document.getElementById("usersTable");
  let list = ALL_USERS.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(userSearch.toLowerCase())
      || u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchStatus = userStatus === "all" || u.status === userStatus;
    return matchSearch && matchStatus;
  });
  if (list.length === 0) { el.innerHTML = emptyState("👥", "No users match your search."); return; }
  el.innerHTML = `
    <table class="data-table">
      <thead><tr>
        <th>ID</th><th>Name</th><th>Email</th><th>Joined</th>
        <th>Bookings</th><th>Total Spent</th><th>Status</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${list.map(u => `
          <tr>
            <td style="font-size:.78rem;color:var(--muted);font-family:monospace">${u.id}</td>
            <td style="font-weight:600">${u.name}</td>
            <td style="color:var(--muted);font-size:.82rem">${u.email}</td>
            <td style="color:var(--muted)">${u.joined}</td>
            <td style="text-align:center;color:var(--light)">${u.bookings}</td>
            <td style="color:var(--gold);font-weight:700">${u.spent}</td>
            <td><span class="badge ${userStatusBadge(u.status)}">${u.status}</span></td>
            <td>
              <div class="action-btns">
                <button class="tbl-btn" onclick="showToast('Viewing ${u.name}...')">View</button>
                <button class="tbl-btn ${u.status === 'banned' ? '' : 'danger'}" onclick="toggleUserBan('${u.id}')">
                  ${u.status === "banned" ? "Unban" : "Ban"}
                </button>
              </div>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>`;
}

function filterUsers(val) { userSearch = val; renderUsersTable(); }
function filterUsersByStatus(val) { userStatus = val; renderUsersTable(); }

function toggleUserBan(id) {
  const u = ALL_USERS.find(x => x.id === id);
  u.status = u.status === "banned" ? "active" : "banned";
  renderUsersTable();
  showToast(u.status === "banned" ? `🚫 ${u.name} has been banned` : `✅ ${u.name} unbanned`);
}

// ── Revenue ───────────────────────────────────────────────────
function renderRevenueTab() { renderGenreRevenue(); renderCityRevenue(); renderTransactions(); }

function renderGenreRevenue() {
  document.getElementById("genreRevenueList").innerHTML = GENRE_REVENUE.map(r => `
    <div class="revenue-row">
      <div class="rev-header"><div class="rev-name">${r.name}</div><div class="rev-amount">${r.amount}</div></div>
      <div class="rev-bar-track"><div class="rev-bar-fill" style="width:${r.pct}%"></div></div>
    </div>`).join("");
}

function renderCityRevenue() {
  document.getElementById("cityRevenueList").innerHTML = CITY_REVENUE.map(r => `
    <div class="revenue-row">
      <div class="rev-header"><div class="rev-name">${r.name}</div><div class="rev-amount">${r.amount}</div></div>
      <div class="rev-bar-track"><div class="rev-bar-fill" style="width:${r.pct}%"></div></div>
    </div>`).join("");
}

function renderTransactions() {
  document.getElementById("transactionTable").innerHTML = `
    <table class="data-table">
      <thead><tr>
        <th>Txn ID</th><th>User</th><th>Movie</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th>
      </tr></thead>
      <tbody>
        ${TRANSACTIONS.map(t => `
          <tr>
            <td style="font-size:.78rem;color:var(--muted);font-family:monospace">${t.id}</td>
            <td style="font-weight:600">${t.user}</td>
            <td>${t.movie}</td>
            <td style="color:var(--gold);font-weight:700">${t.amount}</td>
            <td style="color:var(--muted)">${t.method}</td>
            <td style="color:var(--muted)">${t.date}</td>
            <td><span class="badge ${t.status === 'success' ? 'badge-green' : t.status === 'refunded' ? 'badge-gold' : 'badge-red'}">${t.status}</span></td>
          </tr>
        `).join("")}
      </tbody>
    </table>`;
}

// ── Offers ────────────────────────────────────────────────────
function renderOffersTable() {
  document.getElementById("offersTable").innerHTML = `
    <table class="data-table">
      <thead><tr>
        <th>Title</th><th>Code</th><th>Discount</th><th>Expiry</th><th>Uses</th><th>Status</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${OFFERS.map(o => `
          <tr>
            <td style="font-weight:600">${o.title}</td>
            <td style="font-family:monospace;color:var(--gold);letter-spacing:1px">${o.code}</td>
            <td style="font-weight:700;color:var(--light)">${o.discount}</td>
            <td style="color:var(--muted)">${o.expiry}</td>
            <td style="text-align:center">${o.uses.toLocaleString()}</td>
            <td><span class="badge ${o.status === 'active' ? 'badge-green' : 'badge-muted'}">${o.status}</span></td>
            <td>
              <div class="action-btns">
                <button class="tbl-btn" onclick="toggleOffer(${o.id})">${o.status === 'active' ? 'Pause' : 'Enable'}</button>
                <button class="tbl-btn danger" onclick="askDelete('offer', ${o.id}, '${o.title.replace(/'/g, "\\'")}')">🗑️</button>
              </div>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>`;
}

function openAddOffer() {
  ["oTitle", "oCode", "oDiscount", "oExpiry"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("offerOverlay").classList.add("open");
}

function saveOffer() {
  const title = document.getElementById("oTitle").value.trim();
  const code = document.getElementById("oCode").value.trim().toUpperCase();
  const discount = document.getElementById("oDiscount").value.trim();
  const expiry = document.getElementById("oExpiry").value;
  if (!title || !code || !discount || !expiry) { showToast("⚠️ Please fill in all fields."); return; }
  const newId = Math.max(...OFFERS.map(o => o.id)) + 1;
  const expiryFormatted = new Date(expiry).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  OFFERS.push({ id: newId, title, code, discount: discount + "%", expiry: expiryFormatted, uses: 0, status: "active" });
  document.getElementById("offerOverlay").classList.remove("open");
  renderOffersTable();
  showToast(`✅ Offer "${title}" created!`);
}

function toggleOffer(id) {
  const o = OFFERS.find(x => x.id === id);
  if (o.status === "expired") { showToast("⚠️ Expired offers can't be re-enabled."); return; }
  o.status = o.status === "active" ? "paused" : "active";
  renderOffersTable();
  showToast(`Offer "${o.title}" is now ${o.status}`);
}

// ── Settings ─────────────────────────────────────────────────
function saveSetting(input, name) { showToast(`${name}: ${input.checked ? "ON" : "OFF"}`); }

// ── Helpers ───────────────────────────────────────────────────
function statusBadgeClass(status) {
  if (status === "confirmed") return "badge-green";
  if (status === "pending") return "badge-gold";
  if (status === "cancelled") return "badge-red";
  return "badge-muted";
}
function genreBadgeClass(genre) {
  if (genre === "action") return "badge-red";
  if (genre === "horror") return "badge-muted";
  if (genre === "comedy") return "badge-gold";
  if (genre === "romance") return "badge-blue";
  return "badge-muted";
}
function userStatusBadge(status) {
  if (status === "active") return "badge-green";
  if (status === "inactive") return "badge-muted";
  if (status === "banned") return "badge-red";
  return "badge-muted";
}
function emptyState(icon, msg) {
  return `<div class="empty-dash"><div class="icon">${icon}</div><p>${msg}</p></div>`;
}

// ── Modal & Overlay ───────────────────────────────────────────
function closeOnOverlay(event, id) {
  if (event.target.id === id) document.getElementById(id).classList.remove("open");
}

// ── Mobile ────────────────────────────────────────────────────
function toggleSidebar() {
  document.getElementById("sidebar").classList.toggle("open");
}

document.addEventListener("click", e => {
  const sidebar = document.getElementById("sidebar");
  const menuBtn = document.querySelector(".mobile-menu-btn");
  if (window.innerWidth <= 768 && sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== menuBtn)
    sidebar.classList.remove("open");
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    ["movieOverlay", "offerOverlay", "deleteOverlay"].forEach(id => document.getElementById(id).classList.remove("open"));
    document.getElementById("sidebar").classList.remove("open");
  }
});

// ── Toast ────────────────────────────────────────────────────
function showToast(msg) {
  const c = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = msg;
  c.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
}
