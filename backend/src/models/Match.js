
const mongoose = require('mongoose');

const batterSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  runs: { type: Number, default: 0, min: 0 },
  balls: { type: Number, default: 0, min: 0 },
  isOnStrike: { type: Boolean, default: false },
}, { _id: false });

const bowlerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  overs: { type: Number, default: 0, min: 0 },
  runsConceded: { type: Number, default: 0, min: 0 },
  wickets: { type: Number, default: 0, min: 0 },
}, { _id: false });

const inningsSchema = new mongoose.Schema({
  battingTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true,
  },
  bowlingTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true,
  },
  runs: { type: Number, default: 0, min: 0 },
  wickets: { type: Number, default: 0, min: 0 },
  overs: { type: Number, default: 0, min: 0 },
  totalOvers: { type: Number, default: 20, min: 1 },
  currentBatters: { type: [batterSchema], default: [] },
  currentBowler: { type: bowlerSchema, default: null },
  currentOverBalls: { type: [String], default: [] },
  status: {
    type: String,
    enum: ['upcoming', 'live', 'completed'],
    default: 'upcoming',
  },
}, { _id: false });

const matchSchema = new mongoose.Schema({
  battingTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true,
  },
  bowlingTeam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true,
  },

  runs: { type: Number, default: 0, min: 0 },
  wickets: { type: Number, default: 0, min: 0 },
  overs: { type: Number, default: 0, min: 0 },
  totalOvers: { type: Number, default: 20, min: 1 },

  currentBatters: { type: [batterSchema], default: [] },
  currentBowler: { type: bowlerSchema, default: null },
  currentOverBalls: { type: [String], default: [] },

  inningsNumber: {
    type: Number,
    enum: [1, 2],
    default: 1,
  },

  innings: {
    type: [inningsSchema],
    default: [],
  },

  target: { type: Number, default: null },
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    default: null,
  },
  result: { type: String, default: null },

  pointsApplied: { type: Boolean, default: false },

  scheduledAt: { type: Date, default: null },
  inningsBreakEndsAt: { type: Date, default: null },
  nextMatchAt: { type: Date, default: null },

  status: {
    type: String,
    enum: [
      'upcoming',
      'live',
      'innings_break',
      'completed',
      'abandoned',
    ],
    default: 'upcoming',
    required: true,
  },
}, { timestamps: true });

matchSchema.index({ status: 1, updatedAt: -1 });
matchSchema.index({ battingTeam: 1, bowlingTeam: 1 });

module.exports =
  mongoose.models.Match || mongoose.model('Match', matchSchema);
