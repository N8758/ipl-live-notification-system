const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    short: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    captain: {
      type: String,
      required: true,
      trim: true,
    },
    headCoach: {
      type: String,
      required: true,
      trim: true,
    },
    homeGround: {
      type: String,
      required: true,
      trim: true,
    },
    titles: {
      type: Number,
      default: 0,
      min: 0,
    },
    wins: {
      type: Number,
      default: 0,
      min: 0,
    },
    losses: {
      type: Number,
      default: 0,
      min: 0,
    },
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Team || mongoose.model('Team', teamSchema);