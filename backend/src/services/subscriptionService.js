const Subscription = require('../models/Subscription');

function normalizeSelectedFields(selectedFields) {
  if (selectedFields == null) {
    return [];
  }

  if (
    !Array.isArray(selectedFields) ||
    selectedFields.some((field) => typeof field !== 'string' || !field.trim())
  ) {
    throw new TypeError('selectedFields must be an array of non-empty strings.');
  }

  return [...new Set(selectedFields.map((field) => field.trim()))];
}

async function subscribeToTeam(userId, teamId, selectedFields = []) {
  const filter = { userId, teamId };
  const update = {
    $set: { selectedFields: normalizeSelectedFields(selectedFields) },
  };

  try {
    return await Subscription.findOneAndUpdate(filter, update, {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const subscription = await Subscription.findOneAndUpdate(filter, update, {
      new: true,
      runValidators: true,
    });
    if (!subscription) {
      throw error;
    }

    return subscription;
  }
}

async function unsubscribeFromTeam(userId, teamId) {
  return Subscription.deleteOne({ userId, teamId });
}

module.exports = { subscribeToTeam, unsubscribeFromTeam };