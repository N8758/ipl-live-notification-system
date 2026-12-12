const express = require('express');
const {
  subscribeToTeam,
  unsubscribeFromTeam,
} = require('../controllers/subscriptionController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/:teamId', authMiddleware, subscribeToTeam);
router.delete('/:teamId', authMiddleware, unsubscribeFromTeam);

module.exports = router;