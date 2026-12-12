
const mongoose = require('mongoose');
const Team = require('../models/Team');
const Subscription = require('../models/Subscription');
const subscriptionService = require('../services/subscriptionService');

function getUserId(req) {
  return req.user && (req.user.id || req.user._id);
}

function handleSubscriptionError(error, res, next) {
  if (error instanceof TypeError || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }

  return next(error);
}

// GET: Fetch only the logged-in user's subscriptions
async function getMySubscriptions(req, res, next) {
  const userId = getUserId(req);

  if (!userId) {
    return res.status(401).json({
      message: 'Authentication is required.'
    });
  }

  try {
    const subscriptions = await Subscription.find({ userId })
      .populate('teamId')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      subscriptions,
      count: subscriptions.length
    });
  } catch (error) {
    return next(error);
  }
}

// POST: Subscribe to a team
async function subscribeToTeam(req, res, next) {
  const userId = getUserId(req);
  const body = req.body || {};
  const teamId =
    (req.params && (req.params.teamId || req.params.id)) || body.teamId;

  if (!userId) {
    return res.status(401).json({
      message: 'Authentication is required.'
    });
  }

  if (!mongoose.isValidObjectId(teamId)) {
    return res.status(400).json({
      message: 'Invalid team ID.'
    });
  }

  try {
    const teamExists = await Team.exists({ _id: teamId });

    if (!teamExists) {
      return res.status(404).json({
        message: 'Team not found.'
      });
    }

    // Check whether this user already follows this team
    const existingSubscription = await Subscription.findOne({
      userId,
      teamId
    });

    // Enforce maximum 10 different teams per user
    if (!existingSubscription) {
      const subscriptionCount = await Subscription.countDocuments({
        userId
      });

      if (subscriptionCount >= 10) {
        return res.status(400).json({
          message: 'You can follow a maximum of 10 teams.'
        });
      }
    }

    const subscription = await subscriptionService.subscribeToTeam(
      userId,
      teamId,
      body.selectedFields
    );

    return res.status(200).json({ subscription });
  } catch (error) {
    return handleSubscriptionError(error, res, next);
  }
}

// DELETE: Unsubscribe from a team
async function unsubscribeFromTeam(req, res, next) {
  const userId = getUserId(req);
  const teamId =
    (req.params && (req.params.teamId || req.params.id)) ||
    (req.body && req.body.teamId);

  if (!userId) {
    return res.status(401).json({
      message: 'Authentication is required.'
    });
  }

  if (!mongoose.isValidObjectId(teamId)) {
    return res.status(400).json({
      message: 'Invalid team ID.'
    });
  }

  try {
    const result = await subscriptionService.unsubscribeFromTeam(
      userId,
      teamId
    );

    if (result.deletedCount === 0) {
      return res.status(404).json({
        message: 'Subscription not found.'
      });
    }

    return res.status(200).json({
      message: 'Unsubscribed from team.'
    });
  } catch (error) {
    return handleSubscriptionError(error, res, next);
  }
}

module.exports = {
  getMySubscriptions,
  subscribeToTeam,
  unsubscribeFromTeam,
  subscribe: subscribeToTeam,
  unsubscribe: unsubscribeFromTeam
};
