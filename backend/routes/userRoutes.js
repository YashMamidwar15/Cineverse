const express = require("express");
const {
  getProfile,
  updateProfile,
  updatePassword,
  updatePreferences
} = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.put("/password", updatePassword);
router.put("/preferences", updatePreferences);

module.exports = router;
