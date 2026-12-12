const express = require('express');
const {
  getUserNotifications,
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
} = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authMiddleware, getUserNotifications);
router.patch('/read-all', authMiddleware, markAllNotificationsAsRead);
router.get('/unread-count', authMiddleware, getUnreadNotificationCount);

module.exports = router;