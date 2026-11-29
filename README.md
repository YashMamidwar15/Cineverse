# 🎬 CineVerse — Movie Discovery & Ticket Booking Platform

CineVerse is a full-stack movie discovery and ticket-booking web application built with **HTML, CSS, Vanilla JavaScript, Node.js, Express.js, MongoDB, and Mongoose**, integrated with **The Movie Database (TMDB) API**.

---

## 📁 Folder Structure

```
cineverse/
├── backend/
│   ├── config/
│   │   ├── cinemas.js              # Demonstration cinemas, showtimes, and seat tiers
│   │   ├── db.js                   # MongoDB connection & safe demo data seeding
│   │   └── tmdb.js                 # TMDB credential & image URL config
│   ├── controllers/
│   │   ├── adminController.js      # Real MongoDB admin analytics, bookings, users & offers
│   │   ├── authController.js       # Register, login, logout, current user
│   │   ├── bookingController.js    # Cinemas, occupied seats, promo validation, booking CRUD
│   │   ├── favouriteController.js  # MongoDB favourites CRUD
│   │   ├── movieController.js      # TMDB proxy endpoints
│   │   └── userController.js       # Profile, password & preferences updates
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT cookie/Bearer verification & admin role guard
│   │   └── errorMiddleware.js      # 404 & centralized error handling
│   ├── models/
│   │   ├── Booking.js              # Bookings with compound unique seat-lock index
│   │   ├── Favourite.js            # User-scoped TMDB movie favourites
│   │   ├── Movie.js                # Movie metadata snapshots for booked titles
│   │   ├── Offer.js                # Promo discount codes
│   │   └── User.js                 # Users with bcrypt password hashing
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── favouriteRoutes.js
│   │   ├── movieRoutes.js
│   │   └── userRoutes.js
│   ├── services/
│   │   └── tmdbService.js          # Reusable TMDB client with TTL cache & request dedup
│   ├── utils/
│   │   ├── bookingRef.js           # Unique booking reference generator
│   │   └── validators.js           # Input validation helpers
│   └── server.js                   # Express server entry point (serves only /frontend)
├── frontend/
│   ├── assets/
│   │   ├── icons/favicon.svg
│   │   └── images/
│   │       ├── backdrop-fallback.svg
│   │       └── poster-fallback.svg
│   ├── css/
│   │   ├── variables.css           # Brand palette (#fdbf68, #c0a9b3, #501345, #34454c)
│   │   ├── style.css               # Core design system, navbar, cards, modals, footer
│   │   ├── movie.css               # Details, seat map, booking, auth, profile & admin UI
│   │   └── responsive.css          # Desktop, laptop, tablet & mobile breakpoints
│   ├── js/
│   │   ├── api.js                  # Central API client, escaping, debounce, formatters
│   │   ├── auth.js                 # Server-synced auth session & page guards
│   │   ├── auth-pages.js           # Login & registration form handlers
│   │   ├── booking.js              # Seat map, live occupied seats, promo & confirmation
│   │   ├── favourites.js           # Favourites page & shared heart-toggle logic
│   │   ├── home.js                 # Homepage rails & featured popular hero
│   │   ├── movie-details.js        # Dynamic movie details, cast, trailer & recommendations
│   │   ├── movies.js               # Discovery, genre/year/sort filters, search & pagination
│   │   ├── profile.js              # User stats, booking history, settings & password change
│   │   ├── search.js               # Global debounced navbar search suggestions
│   │   ├── ui.js                   # Shared navbar, footer & movie cards
│   │   └── admin.js                # Admin overview, bookings, users & promo management
│   ├── pages/
│   │   ├── admin.html
│   │   ├── booking.html
│   │   ├── favourites.html
│   │   ├── login.html
│   │   ├── movie-details.html
│   │   ├── movies.html
│   │   ├── profile.html
│   │   └── register.html
│   └── index.html                  # Homepage
├── .env.example                    # Environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` (already created locally for you) and add your TMDB credentials from [TMDB API Settings](https://www.themoviedb.org/settings/api):

| Variable | Required | Description |
|---|---|---|
| `PORT` | No (default `3000`) | HTTP server port (defaults to `3000` to avoid macOS AirPlay Receiver on `5000`) |
| `NODE_ENV` | No (`development`) | `development` or `production` |
| `MONGODB_URI` | Yes | MongoDB connection string (default `mongodb://localhost:27017/cineverse`) |
| `JWT_SECRET` | Yes | Secret key used to sign authentication JWT cookies |
| `JWT_EXPIRES_IN` | No (`7d`) | JWT lifetime |
| `TMDB_READ_ACCESS_TOKEN` | Recommended* | TMDB v4 Read Access Token (Bearer auth) |
| `TMDB_API_KEY` | Alternative* | TMDB v3 API Key (used if `TMDB_READ_ACCESS_TOKEN` is omitted) |
| `TMDB_BASE_URL` | No | Defaults to `https://api.themoviedb.org/3` |
| `TMDB_IMAGE_BASE_URL` | No | Defaults to `https://image.tmdb.org/t/p` |
| `CORS_ORIGIN` | No | Optional comma-separated list of allowed origins |

\* Provide either `TMDB_READ_ACCESS_TOKEN` or `TMDB_API_KEY`. Credentials are read strictly on the backend and never exposed to frontend JavaScript.

---

## 🚀 Installation & Running

### Prerequisites
- **Node.js** v20+
- **MongoDB** running locally on port `27017` (or a valid `MONGODB_URI`)

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Add your TMDB credentials to .env
#    TMDB_READ_ACCESS_TOKEN=...   (or TMDB_API_KEY=...)

# 3. Start the server
npm start

# Development mode (auto-restarts on backend file changes)
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## 🔑 Seeded Demo Accounts

If not already present in MongoDB, CineVerse seeds two demo accounts with bcrypt-hashed passwords:

| Role | Email | Password |
|---|---|---|
| User | `rohan@email.com` | `test123` |
| Admin | `admin@cineverse.com` | `admin123` |

*(Any legacy plaintext user passwords from earlier CineVerse databases are transparently verified and upgraded to bcrypt hashes on next sign-in.)*

Seeded demonstration promo codes: `WELCOME20` (20% off, min ₹200), `COUPLE100` (₹100 off, min ₹400), `STUDENT15` (15% off, min ₹150).

---

## 📡 Backend API Documentation

### System
- `GET /api/health` — Server status & whether TMDB credentials are configured

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register user (`name`, `email`, `password`, `city`, `phone`)
- `POST /api/auth/login` — Authenticate and set `httpOnly` JWT cookie
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` *(auth)* — Return current authenticated user

### Movies — TMDB Proxy & Theatrical Availability (`/api/movies`)
- `GET /api/movies/status` — Check TMDB configuration state
- `GET /api/movies/genres` — Official TMDB genre list
- `GET /api/movies/now-showing?page=&refresh=` — **Strictly bookable** movies currently running in theatres (validated via TMDB `/movie/now_playing`, release date `<= today`, and configured CineVerse cinema/showtime availability)
- `GET /api/movies/popular?page=` — Popular movies (annotated with live booking availability)
- `GET /api/movies/now-playing?page=` — Alias for `/api/movies/now-showing`
- `GET /api/movies/upcoming?page=` — Upcoming releases (marked `upcoming` / Coming Soon; not bookable)
- `GET /api/movies/top-rated?page=` — Top-rated movies (annotated with live booking availability)
- `GET /api/movies/trending?window=week&page=` — Trending movies (`day` or `week`)
- `GET /api/movies/search?query=&page=&year=` — Search full TMDB movie catalog
- `GET /api/movies/discover?genre=&sort_by=&year=&min_rating=&page=` — Discover & filter movies
- `GET /api/movies/:id?full=true` — Full movie details with live booking eligibility (`isBookable`, `bookingStatus`)
- `GET /api/movies/:id/credits` — Cast, directors, and writers
- `GET /api/movies/:id/videos` — Trailers & videos (highlights official YouTube trailer)
- `GET /api/movies/:id/similar?page=` — Similar movies
- `GET /api/movies/:id/recommendations?page=` — Recommended movies

### Favourites (`/api/favourites`) *(auth required)*
- `GET /api/favourites` — List user's saved favourites
- `GET /api/favourites/check/:movieId` — Check if a movie is saved
- `POST /api/favourites` — Save a movie to MongoDB
- `DELETE /api/favourites/:movieId` — Remove a movie from favourites

### Ticket Bookings (`/api/bookings`)
- `GET /api/bookings/cinemas?city=` — Demonstration venues, dates, seat layout & active promo codes
- `GET /api/bookings/seats?movieId=&cinemaId=&date=&showtime=` — Live occupied seats & row pricing
- `POST /api/bookings/validate-promo` *(auth)* — Validate promo code against subtotal
- `POST /api/bookings` *(auth)* — Create booking, lock seats (prevents double-booking), generate `bookingRef`
- `GET /api/bookings/my?status=` *(auth)* — Logged-in user's booking history
- `GET /api/bookings/:id` *(auth, owner/admin)* — Get single booking details
- `PATCH /api/bookings/:id/cancel` *(auth, owner/admin)* — Cancel booking and release seats

### User Profile (`/api/users`) *(auth required)*
- `GET /api/users/profile` — Profile details & aggregated booking/favourite stats
- `PUT /api/users/profile` — Update name, email, phone, and city
- `PUT /api/users/password` — Verify current password and update bcrypt hash
- `PUT /api/users/preferences` — Save notification preferences

### Admin (`/api/admin`) *(admin role required)*
- `GET /api/admin/overview` — Aggregated revenue, tickets, users, top movies & city breakdown
- `GET /api/admin/bookings?search=&status=` — View/filter all customer bookings
- `PATCH /api/admin/bookings/:id/status` — Confirm or cancel a booking
- `GET /api/admin/users?search=&status=` — View/filter all users with spend & booking counts
- `PATCH /api/admin/users/:id/status` — Ban or unban a user
- `GET /api/admin/offers` — List promo offers
- `POST /api/admin/offers` — Create promo offer
- `PATCH /api/admin/offers/:id/toggle` — Pause or activate offer
- `DELETE /api/admin/offers/:id` — Delete offer

---

## ☁️ Deploying on Vercel (Full-Stack Serverless)

CineVerse is pre-configured to deploy **both frontend and Express backend together on Vercel** using `vercel.json` (Edge CDN for `/frontend`) and `api/index.js` (Serverless Function for `/api/*`).

### 1. MongoDB Atlas Network Access
In MongoDB Atlas → **Network Access** → **Add IP Address** → select **Allow Access from Anywhere (`0.0.0.0/0`)** so Vercel's dynamic serverless IPs can connect.

### 2. Import into Vercel
1. Push your repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import your `Cineverse` repo.
3. Leave Framework Preset as **Other** (`vercel.json` automatically configures `outputDirectory: "frontend"` and routes `/api/*` to `api/index.js`).

### 3. Add Environment Variables in Vercel Project Settings
Add the following in **Settings → Environment Variables**:
- `NODE_ENV` = `production`
- `MONGODB_URI` = your MongoDB Atlas connection string
- `JWT_SECRET` = a strong random secret (32+ chars)
- `JWT_EXPIRES_IN` = `7d`
- `TMDB_READ_ACCESS_TOKEN` = your TMDB v4 Read Access Token (or `TMDB_API_KEY`)
- `TMDB_BASE_URL` = `https://api.themoviedb.org/3`
- `TMDB_IMAGE_BASE_URL` = `https://image.tmdb.org/t/p`
- `CORS_ORIGIN` = your deployed Vercel URL with **no trailing slash** (e.g. `https://cineverse.vercel.app`) — or leave blank when frontend and backend share the same Vercel domain (preview URLs and same-origin requests are automatically allowed).

---

## ⚠️ Demonstration Scope Notes
- **Ticket Booking & Payments**: Cinemas, showtimes, and seat prices are configurable demonstration inventory in `backend/config/cinemas.js`. Seat locks, double-booking prevention, and booking references are fully persisted in MongoDB, but no real-world theatre ticketing API or payment gateway is charged.
- **TMDB Live Data**: Movie listings, posters, trailers, cast, and search activate automatically as soon as you add `TMDB_READ_ACCESS_TOKEN` or `TMDB_API_KEY` to `.env` and restart the server.
