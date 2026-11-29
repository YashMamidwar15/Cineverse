const express = require("express");
const {
  getFavourites,
  checkFavourite,
  addFavourite,
  removeFavourite
} = require("../controllers/favouriteController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getFavourites);
router.get("/check/:movieId", checkFavourite);
router.post("/", addFavourite);
router.delete("/:movieId", removeFavourite);

module.exports = router;
