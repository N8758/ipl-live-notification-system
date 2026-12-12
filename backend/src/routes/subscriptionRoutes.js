
const express = require('express');

const {
  getMySubscriptions,
  subscribeToTeam,
  unsubscribeFromTeam
} = require('../controllers/subscriptionController');

const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Get only the logged-in user's subscriptions
router.get('/', authMiddleware, getMySubscriptions);

// Follow a team
router.post('/:teamId', authMiddleware, subscribeToTeam);

// Unfollow a team
router.delete('/:teamId', authMiddleware, unsubscribeFromTeam);

module.exports = router;
