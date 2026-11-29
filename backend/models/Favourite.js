const mongoose = require("mongoose");

const favouriteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    movieId: {
      type: Number,
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    posterPath: {
      type: String,
      default: null
    },
    backdropPath: {
      type: String,
      default: null
    },
    releaseDate: {
      type: String,
      default: ""
    },
    voteAverage: {
      type: Number,
      default: 0
    },
    overview: {
      type: String,
      default: ""
    },
    genres: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

favouriteSchema.index({ user: 1, movieId: 1 }, { unique: true });

module.exports = mongoose.model("Favourite", favouriteSchema);
