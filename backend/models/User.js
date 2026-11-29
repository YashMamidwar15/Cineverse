const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const BCRYPT_REGEX = /^\$2[aby]\$\d{2}\$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
      maxlength: [80, "Name cannot exceed 80 characters."]
    },
    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address."]
    },
    password: {
      type: String,
      required: [true, "Password is required."],
      minlength: [6, "Password must be at least 6 characters."]
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },
    city: {
      type: String,
      default: "Mumbai",
      trim: true
    },
    phone: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ["active", "banned"],
      default: "active"
    },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      newReleaseAlerts: { type: Boolean, default: true },
      promoOffers: { type: Boolean, default: false }
    },
    joined: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  if (BCRYPT_REGEX.test(this.password)) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Supports bcrypt hashes as well as transparently upgrading legacy plaintext
 * passwords from earlier versions of the CineVerse database.
 */
userSchema.methods.verifyPassword = async function (candidatePassword) {
  if (!candidatePassword || !this.password) {
    return { matched: false, needsRehash: false };
  }
  if (BCRYPT_REGEX.test(this.password)) {
    const matched = await bcrypt.compare(candidatePassword, this.password);
    return { matched, needsRehash: false };
  }
  const matched = this.password === candidatePassword;
  return { matched, needsRehash: matched };
};

userSchema.methods.toSafeObject = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    city: this.city || "Mumbai",
    phone: this.phone || "",
    status: this.status || "active",
    preferences: {
      emailNotifications: this.preferences?.emailNotifications ?? true,
      newReleaseAlerts: this.preferences?.newReleaseAlerts ?? true,
      promoOffers: this.preferences?.promoOffers ?? false
    },
    joined: this.joined || this.createdAt
  };
};

module.exports = mongoose.model("User", userSchema);
