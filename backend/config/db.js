const mongoose = require("mongoose");
const User = require("../models/User");
const Offer = require("../models/Offer");

let cachedConnection = null;
let cachedPromise = null;
let seededThisProcess = false;

async function seedInitialData() {
  if (seededThisProcess) return;
  try {
    // Seed demo accounts only if they do not already exist (preserves existing DB data)
    const demoUsers = [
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
    ];

    for (const demo of demoUsers) {
      const exists = await User.findOne({ email: demo.email });
      if (!exists) {
        const user = new User(demo);
        await user.save();
        console.log(`🌱 Seeded demo ${demo.role}: ${demo.email}`);
      }
    }

    // Seed sample promo offers if none exist
    const offerCount = await Offer.countDocuments();
    if (offerCount === 0) {
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      await Offer.insertMany([
        {
          title: "Welcome 20% Off",
          code: "WELCOME20",
          discountType: "percent",
          discountValue: 20,
          minAmount: 200,
          expiryDate: nextYear,
          status: "active"
        },
        {
          title: "Couple Night Flat ₹100 Off",
          code: "COUPLE100",
          discountType: "flat",
          discountValue: 100,
          minAmount: 400,
          expiryDate: nextYear,
          status: "active"
        },
        {
          title: "Student 15% Discount",
          code: "STUDENT15",
          discountType: "percent",
          discountValue: 15,
          minAmount: 150,
          expiryDate: nextYear,
          status: "active"
        }
      ]);
      console.log("🌱 Seeded default demonstration promo offers");
    }

    seededThisProcess = true;
  } catch (err) {
    console.error("⚠️ Seed warning:", err.message);
  }
}

async function connectDB() {
  // Reuse active connection across warm Vercel serverless invocations
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/cineverse";

  cachedPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 10
    })
    .then(async (conn) => {
      cachedConnection = conn;
      console.log(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
      await seedInitialData();
      return conn;
    })
    .catch((err) => {
      cachedPromise = null;
      cachedConnection = null;
      console.error(`❌ MongoDB Connection Error: ${err.message}`);
      throw err;
    });

  return cachedPromise;
}

module.exports = { connectDB };
