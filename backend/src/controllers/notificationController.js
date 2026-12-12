const Notification = require('../models/Notification');

function getUserId(req) {
  return req.user && (req.user.id || req.user._id);
}

function requireUserId(req, res) {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ message: 'Authentication is required.' });
    return null;
  }

  return userId;
}

async function getUserNotifications(req, res, next) {
  const userId = requireUserId(req, res);
  if (!userId) {
    return;
  }

  try {
    const notifications = await Notification.find({ userId }).sort({
      createdAt: -1,
    });
    return res.status(200).json({ notifications });
  } catch (error) {
    return next(error);
  }
}

async function markAllNotificationsAsRead(req, res, next) {
  const userId = requireUserId(req, res);
  if (!userId) {
    return;
  }

  try {
    const result = await Notification.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true } }
    );
    return res.status(200).json({ modifiedCount: result.modifiedCount });
  } catch (error) {
    return next(error);
  }
}

async function getUnreadNotificationCount(req, res, next) {
  const userId = requireUserId(req, res);
  if (!userId) {
    return;
  }

  try {
    const count = await Notification.countDocuments({ userId, isRead: false });
    return res.status(200).json({ count });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getUserNotifications,
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
  getNotifications: getUserNotifications,
  markAllAsRead: markAllNotificationsAsRead,
  getUnreadCount: getUnreadNotificationCount,
};