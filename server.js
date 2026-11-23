const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static("."));

// ── MongoDB Connection ────────────────────────────────────────
mongoose.connect("mongodb://localhost:27017/cineverse")
  .then(() => {
    console.log("✅ MongoDB Connected");
    seedUsers();
  })
  .catch(err => console.log("❌ Connection Error:", err));

// ── Schemas ───────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  city: { type: String, default: "Mumbai" },
  phone: { type: String, default: "" },
  joined: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);

// ── Seed Demo Users ───────────────────────────────────────────
async function seedUsers() {
  try {
    const count = await User.countDocuments();
    if (count === 0) {
      await User.insertMany([
        {
          name: "Rohan Kumar",
          email: "rohan@email.com",
          password: "test123",
          role: "user",
          city: "Mumbai",
          phone: "+91 9876543210"
        },
        {
          name: "Admin",
          email: "admin@cineverse.com",
          password: "admin123",
          role: "admin",
          city: "Mumbai",
          phone: "+91 9000000000"
        }
      ]);
      console.log("🌱 Demo users seeded:");
      console.log("   👤 User:  rohan@email.com  / test123");
      console.log("   🔑 Admin: admin@cineverse.com / admin123");
    }
  } catch (e) {
    // already seeded
  }
}

// ── Routes ────────────────────────────────────────────────────

// Register
app.post("/register", async (req, res) => {
  try {
    const { name, email, password, city } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email and password are required." });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing)
      return res.status(409).json({ message: "Email already registered. Please sign in." });

    const user = new User({ name, email, password, city: city || "Mumbai", role: "user" });
    await user.save();

    res.json({
      message: "Registration successful!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// Login
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required." });

    const user = await User.findOne({ email: email.toLowerCase(), password });

    if (!user)
      return res.status(401).json({ message: "Invalid email or password." });

    res.json({
      message: "Login successful!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        city: user.city
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// Get user profile
app.get("/user/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found." });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
});

// Update user profile
app.put("/user/:id", async (req, res) => {
  try {
    const { name, email, city, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, city, phone },
      { new: true }
    ).select("-password");
    res.json({ message: "Profile updated!", user });
  } catch (err) {
    res.status(500).json({ message: "Server error." });
  }
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "CineVerse API running 🎬" });
});

// ── Start Server ──────────────────────────────────────────────
app.listen(5000, () => {
  console.log("\n🎬 CineVerse server running on http://localhost:5000");
  console.log("📂 Serving static files from current directory\n");
});
