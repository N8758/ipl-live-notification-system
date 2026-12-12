const Notification = require('../models/Notification');
const Subscription = require('../models/Subscription');

function formatValue(value) {
  if (value === null || value === undefined) {
    return 'null';
  }

  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function formatChanges(changes) {
  return changes
    .map(
      ({ field, oldValue, newValue }) =>
        `${field}: ${formatValue(oldValue)} -> ${formatValue(newValue)}`
    )
    .join('; ');
}

async function notifySubscribersOfTeamChanges(team, changes, { eventId } = {}) {
  const teamId = team && (team._id || team.id);
  const teamName = team && team.name;

  if (!teamId || typeof teamName !== 'string' || !teamName.trim()) {
    throw new TypeError('A team with an ID and name is required.');
  }
  if (
    !Array.isArray(changes) ||
    changes.some(
      (change) => !change || typeof change.field !== 'string' || !change.field.trim()
    )
  ) {
    throw new TypeError('changes must be an array of changes with field names.');
  }
  if (eventId !== undefined && (typeof eventId !== 'string' || !eventId.trim())) {
    throw new TypeError('eventId must be a non-empty string when provided.');
  }

  const normalizedChanges = changes.map((change) => ({
    field: change.field.trim(),
    oldValue: change.oldValue == null ? null : change.oldValue,
    newValue: change.newValue == null ? null : change.newValue,
  }));
  if (normalizedChanges.length === 0) {
    return [];
  }

  const subscriptions = await Subscription.find({ teamId }).select(
    'userId selectedFields'
  );
  const recipients = new Map();

  for (const subscription of subscriptions) {
    const userId = subscription.userId.toString();
    const selectedFields = subscription.selectedFields || [];
    const recipient = recipients.get(userId) || {
      selectedFields: new Set(),
      receivesAllChanges: false,
    };

    if (selectedFields.length === 0) {
      recipient.receivesAllChanges = true;
    } else {
      for (const field of selectedFields) {
        recipient.selectedFields.add(field);
      }
    }

    recipients.set(userId, recipient);
  }

  const notifications = [];
  for (const [userId, recipient] of recipients) {
    const userChanges = recipient.receivesAllChanges
      ? normalizedChanges
      : normalizedChanges.filter((change) =>
          recipient.selectedFields.has(change.field)
        );
    if (userChanges.length === 0) {
      continue;
    }

    const title = `${teamName.trim()} update`;
    const message = formatChanges(userChanges);
    notifications.push({
      userId,
      teamId,
      teamName: teamName.trim(),
      title,
      message,
      changes: userChanges,
      isRead: false,
      ...(eventId ? { changeEventId: eventId } : {}),
    });
  }

  if (notifications.length === 0) {
    return [];
  }

  if (eventId) {
    await Notification.init();
    const savedNotifications = [];

    for (const notification of notifications) {
      const filter = {
        userId: notification.userId,
        changeEventId: eventId,
      };

      try {
        const now = new Date();
        const result = await Notification.updateOne(
          filter,
          {
            $setOnInsert: {
              ...notification,
              createdAt: now,
              updatedAt: now,
            },
          },
          { upsert: true, runValidators: true, timestamps: false }
        );

        if (result.upsertedCount === 1) {
          const savedNotification = await Notification.findOne(filter);
          if (!savedNotification) {
            throw new Error('A newly inserted notification could not be retrieved.');
          }
          savedNotifications.push(savedNotification);
        }
      } catch (error) {
        if (error.code === 11000 && (await Notification.exists(filter))) {
          continue;
        }
        throw error;
      }
    }

    return savedNotifications;
  }

  const notificationsToInsert = [];
  for (const notification of notifications) {
    const duplicate = await Notification.exists({
      userId: notification.userId,
      teamId,
      title: notification.title,
      message: notification.message,
      changes: notification.changes,
    });
    if (!duplicate) {
      notificationsToInsert.push(notification);
    }
  }
  if (notificationsToInsert.length === 0) {
    return [];
  }

  return Notification.insertMany(notificationsToInsert);
}

module.exports = { notifySubscribersOfTeamChanges };