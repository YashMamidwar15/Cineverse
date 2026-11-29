const express = require("express");
const adminController = require("../controllers/adminController");
const { protect, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, requireAdmin);

router.get("/overview", adminController.getAdminOverview);
router.get("/bookings", adminController.getAllBookings);
router.patch("/bookings/:id/status", adminController.updateBookingStatus);
router.get("/users", adminController.getAllUsers);
router.patch("/users/:id/status", adminController.updateUserStatus);
router.get("/offers", adminController.getOffers);
router.post("/offers", adminController.createOffer);
router.patch("/offers/:id/toggle", adminController.toggleOfferStatus);
router.delete("/offers/:id", adminController.deleteOffer);

module.exports = router;
