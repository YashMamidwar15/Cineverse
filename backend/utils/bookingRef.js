const crypto = require("crypto");

/**
 * Generates a unique, human-readable booking reference: e.g. CV-20261130-8A4F2C
 */
function generateBookingRef() {
  const now = new Date();
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CV-${datePart}-${randomPart}`;
}

module.exports = { generateBookingRef };
