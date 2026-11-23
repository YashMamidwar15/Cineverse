# 🎬 CineVerse — Full Stack Movie Booking Platform

A complete, interconnected cinema booking website with three linked pages, real authentication, and role-based access.

---

## 📁 Project Structure

```
cineverse/
├── server.js              ← Express + Mongoose backend
├── package.json
├── auth.js                ← Shared auth utilities (used by all pages)
│
├── index.html             ← Main site (movie listings, booking)
├── style.css              ← Main site styles
├── app.js                 ← Main site logic
│
├── user-dashboard.html    ← User dashboard (bookings, wishlist, rewards)
├── user-dashboard.css     ← User dashboard styles
├── user-dashboard.js      ← User dashboard logic
│
├── admin-dashboard.html   ← Admin panel (movies CRUD, users, revenue)
├── admin-dashboard.css    ← Admin styles
└── admin-dashboard.js     ← Admin logic
```

---

## 🚀 Setup & Run

### 1. Prerequisites
- Node.js (v20+)
- MongoDB running locally on port 27017

### 2. Install dependencies
```bash
npm install
```

### 3. Start the server
```bash
npm start
```

Server runs on **http://localhost:5000**

### 4. Open the site
Open **http://localhost:5000/index.html** in your browser.

> The server also serves all static files, so every page is accessible via http://localhost:5000/

---

## 🔑 Demo Accounts

Two accounts are **automatically seeded** on first run:

| Role  | Email                    | Password   | Redirects to        |
|-------|--------------------------|------------|---------------------|
| User  | `rohan@email.com`        | `test123`  | User Dashboard      |
| Admin | `admin@cineverse.com`    | `admin123` | Admin Panel         |

---

## 🔗 How Pages Are Linked

```
index.html
  ├── Sign In → stores user in localStorage → updates nav
  ├── [Logged-in User] My Dashboard → user-dashboard.html
  ├── [Logged-in Admin] Admin Panel → admin-dashboard.html
  └── Book Now → requires login (opens auth modal if not logged in)

user-dashboard.html
  ├── Auth guard: redirects to index.html if not logged in
  ├── Browse Movies → back to index.html
  ├── Back to Home → index.html
  └── Sign Out → clears session → index.html

admin-dashboard.html
  ├── Auth guard: redirects to index.html if not logged in OR not admin
  ├── Back to Site → index.html
  └── Sign Out → clears session → index.html
```

---

## ✨ Features

**Main Site (index.html)**
- Browse 12 movies with filtering, sorting, search
- Genre filter pills, language filter
- Wishlist (heart button on cards)
- Booking modal with seat picker + showtime selection
- Cart with checkout
- Sign In / Register modal with demo account shortcuts
- Role-aware navigation (shows dashboard link when logged in)
- Smooth page transitions

**User Dashboard**
- Overview with stats, upcoming shows, recommendations, spending chart
- Bookings tab (filter by upcoming/past, cancel bookings)
- Wishlist tab
- Watch history with star ratings
- Rewards & points system
- Settings (profile, preferences, password)

**Admin Panel** (admin only)
- Dashboard overview with revenue chart + top movies
- Movies CRUD (add, edit, pause, delete)
- Bookings management (approve, cancel)
- Users management (ban/unban)
- Revenue analytics (genre, city, transactions)
- Offers/discount codes management
- Site settings + maintenance toggles

---

## 🔒 Auth Flow

1. User submits login form → POST `/login`
2. Server validates credentials → returns `{ id, name, email, role }`
3. Frontend stores user in `localStorage` as `cineverse_user`
4. `auth.js` provides `getUser()`, `requireAuth()`, `requireAdmin()` guards
5. Dashboard pages call the guard on load → redirect if not authenticated
6. Logout clears localStorage and redirects to index.html
