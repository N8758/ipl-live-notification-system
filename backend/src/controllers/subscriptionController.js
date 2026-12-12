const mongoose = require('mongoose');
const Team = require('../models/Team');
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

async function subscribeToTeam(req, res, next) {
  const userId = getUserId(req);
  const body = req.body || {};
  const teamId =
    (req.params && (req.params.teamId || req.params.id)) || body.teamId;

  if (!userId) {
    return res.status(401).json({ message: 'Authentication is required.' });
  }
  if (!mongoose.isValidObjectId(teamId)) {
    return res.status(400).json({ message: 'Invalid team ID.' });
  }

  try {
    const teamExists = await Team.exists({ _id: teamId });
    if (!teamExists) {
      return res.status(404).json({ message: 'Team not found.' });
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

async function unsubscribeFromTeam(req, res, next) {
  const userId = getUserId(req);
  const teamId =
    (req.params && (req.params.teamId || req.params.id)) ||
    (req.body && req.body.teamId);

  if (!userId) {
    return res.status(401).json({ message: 'Authentication is required.' });
  }
  if (!mongoose.isValidObjectId(teamId)) {
    return res.status(400).json({ message: 'Invalid team ID.' });
  }

  try {
    const result = await subscriptionService.unsubscribeFromTeam(userId, teamId);
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Subscription not found.' });
    }

    return res.status(200).json({ message: 'Unsubscribed from team.' });
  } catch (error) {
    return handleSubscriptionError(error, res, next);
  }
}

module.exports = {
  subscribeToTeam,
  unsubscribeFromTeam,
  subscribe: subscribeToTeam,
  unsubscribe: unsubscribeFromTeam,
};