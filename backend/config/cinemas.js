/**
 * Configurable demonstration cinema venues, showtimes, and seat map tiers.
 * Clearly marked as a demonstration booking inventory (no real cinema ticketing
 * or payment gateway integration is claimed).
 */

const SEAT_LAYOUT = {
  rows: [
    { row: "A", tier: "Front", price: 180, cols: 10 },
    { row: "B", tier: "Front", price: 180, cols: 10 },
    { row: "C", tier: "Regular", price: 240, cols: 10 },
    { row: "D", tier: "Regular", price: 240, cols: 10 },
    { row: "E", tier: "Regular", price: 240, cols: 10 },
    { row: "F", tier: "Premium", price: 320, cols: 10 },
    { row: "G", tier: "Premium", price: 320, cols: 10 },
    { row: "H", tier: "VIP Recliner", price: 450, cols: 8 }
  ],
  aisleAfterCol: 5,
  maxSeatsPerBooking: 10,
  convenienceFeePerSeat: 25,
  currency: "INR",
  currencySymbol: "₹"
};

const CINEMAS = [
  {
    id: "cin-mum-imax",
    name: "CineVerse Grand IMAX",
    city: "Mumbai",
    address: "Lower Parel, Phoenix Palladium, Mumbai",
    screen: "Screen 1 — IMAX Laser",
    format: "IMAX",
    enabled: true,
    priceMultiplier: 1.15,
    showtimes: ["10:15 AM", "1:30 PM", "4:45 PM", "8:00 PM", "10:45 PM"]
  },
  {
    id: "cin-mum-dolby",
    name: "CineVerse Luxe Andheri",
    city: "Mumbai",
    address: "Infiniti Mall, Andheri West, Mumbai",
    screen: "Screen 3 — Dolby Atmos",
    format: "Dolby Atmos",
    enabled: true,
    priceMultiplier: 1.0,
    showtimes: ["11:00 AM", "2:15 PM", "5:30 PM", "8:45 PM"]
  },
  {
    id: "cin-del-select",
    name: "CineVerse Select Saket",
    city: "Delhi",
    address: "Select CITYWALK, Saket, New Delhi",
    screen: "Screen 2 — 4K Atmos",
    format: "4K Atmos",
    enabled: true,
    priceMultiplier: 1.05,
    showtimes: ["10:30 AM", "1:45 PM", "5:00 PM", "8:30 PM", "11:00 PM"]
  },
  {
    id: "cin-blr-orion",
    name: "CineVerse Orion Plaza",
    city: "Bangalore",
    address: "Brigade Gateway, Rajajinagar, Bangalore",
    screen: "Screen 4 — IMAX 2D",
    format: "IMAX",
    enabled: true,
    priceMultiplier: 1.1,
    showtimes: ["10:00 AM", "1:15 PM", "4:30 PM", "7:45 PM", "10:30 PM"]
  },
  {
    id: "cin-hyd-jubilee",
    name: "CineVerse Jubilee Gold",
    city: "Hyderabad",
    address: "Road No. 36, Jubilee Hills, Hyderabad",
    screen: "Screen 1 — 4K Laser",
    format: "4K Laser",
    enabled: true,
    priceMultiplier: 0.95,
    showtimes: ["11:15 AM", "2:30 PM", "6:00 PM", "9:15 PM"]
  },
  {
    id: "cin-che-marina",
    name: "CineVerse Marina Arena",
    city: "Chennai",
    address: "Express Avenue, Royapettah, Chennai",
    screen: "Screen 2 — Dolby Digital",
    format: "Dolby",
    enabled: true,
    priceMultiplier: 0.9,
    showtimes: ["10:45 AM", "2:00 PM", "5:15 PM", "8:30 PM"]
  },
  {
    id: "cin-pun-pavilion",
    name: "CineVerse Pavilion West",
    city: "Pune",
    address: "Senapati Bapat Road, Pune",
    screen: "Screen 5 — 4K Atmos",
    format: "4K Atmos",
    enabled: true,
    priceMultiplier: 0.95,
    showtimes: ["11:30 AM", "3:00 PM", "6:30 PM", "9:45 PM"]
  }
];

/**
 * Optional per-movie cinema assignment overrides.
 * Map<number, string[]>:
 * - Absent key: all enabled cinemas with configured showtimes serve this eligible movie.
 * - Array of cinema IDs (e.g. ["cin-mum-imax"]): only those cinemas serve the movie.
 * - Empty array []: no cinema/showtime is configured for this movie (booking unavailable).
 */
const MOVIE_CINEMA_OVERRIDES = new Map();

function setMovieCinemaOverride(movieId, cinemaIds) {
  const numId = Number(movieId);
  if (!Number.isInteger(numId)) return;
  if (cinemaIds === null || cinemaIds === undefined) {
    MOVIE_CINEMA_OVERRIDES.delete(numId);
  } else {
    MOVIE_CINEMA_OVERRIDES.set(numId, Array.isArray(cinemaIds) ? cinemaIds : []);
  }
}

function getConfiguredCinemasForMovie(movieId) {
  const activeCinemas = CINEMAS.filter(
    (c) => c.enabled !== false && Array.isArray(c.showtimes) && c.showtimes.length > 0
  );
  const numId = Number(movieId);
  if (Number.isInteger(numId) && MOVIE_CINEMA_OVERRIDES.has(numId)) {
    const allowedIds = new Set(MOVIE_CINEMA_OVERRIDES.get(numId));
    return activeCinemas.filter((c) => allowedIds.has(c.id));
  }
  return activeCinemas;
}

function hasConfiguredShowtimes(movieId) {
  return getConfiguredCinemasForMovie(movieId).length > 0;
}

function getCinemaById(cinemaId) {
  return CINEMAS.find((c) => c.id === cinemaId && c.enabled !== false) || null;
}

function getAllValidSeatMap(priceMultiplier = 1) {
  const seatMap = new Map();
  for (const rowDef of SEAT_LAYOUT.rows) {
    const adjustedPrice = Math.round((rowDef.price * priceMultiplier) / 10) * 10;
    for (let c = 1; c <= rowDef.cols; c++) {
      const code = `${rowDef.row}${c}`;
      seatMap.set(code, {
        seat: code,
        row: rowDef.row,
        col: c,
        tier: rowDef.tier,
        price: adjustedPrice
      });
    }
  }
  return seatMap;
}

function getAvailableDates(days = 7) {
  const dates = [];
  const now = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    dates.push(`${yyyy}-${mm}-${dd}`);
  }
  return dates;
}

module.exports = {
  SEAT_LAYOUT,
  CINEMAS,
  getCinemaById,
  getConfiguredCinemasForMovie,
  hasConfiguredShowtimes,
  setMovieCinemaOverride,
  getAllValidSeatMap,
  getAvailableDates
};
