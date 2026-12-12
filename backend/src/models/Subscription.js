const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
    },
    selectedFields: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

subscriptionSchema.index({ userId: 1, teamId: 1 }, { unique: true });

module.exports =
  mongoose.models.Subscription ||
  mongoose.model('Subscription', subscriptionSchema);