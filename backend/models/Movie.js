const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    tmdbId: {
      type: Number,
      required: true,
      unique: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    overview: {
      type: String,
      default: ""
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
    runtime: {
      type: Number,
      default: null
    },
    voteAverage: {
      type: Number,
      default: 0
    },
    voteCount: {
      type: Number,
      default: 0
    },
    genres: {
      type: [String],
      default: []
    },
    originalLanguage: {
      type: String,
      default: "en"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Movie", movieSchema);
