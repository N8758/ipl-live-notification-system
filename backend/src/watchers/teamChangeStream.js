const { isDeepStrictEqual } = require('node:util');
const Team = require('../models/Team');
const notificationService = require('../services/notificationService');
const { getSocketServer } = require('../sockets/socketServer');

const TEAM_FIELDS = [
  'name',
  'short',
  'captain',
  'headCoach',
  'homeGround',
  'titles',
  'wins',
  'losses',
  'points',
];
const IGNORED_FIELDS = new Set(['_id', '__v', 'createdAt', 'updatedAt']);

let activeWatcher;

function valueAtPath(object, path) {
  return path.split('.').reduce((value, part) => {
    if (value == null) {
      return undefined;
    }
    return value[part];
  }, object);
}

function buildChanges(change, team) {
  const before = change.fullDocumentBeforeChange;
  const description = change.updateDescription;
  const changes = [];
  const changedFields = new Set();

  if (description && description.updatedFields) {
    for (const [field, newValue] of Object.entries(description.updatedFields)) {
      if (IGNORED_FIELDS.has(field)) {
        continue;
      }

      changedFields.add(field);
      changes.push({
        field,
        oldValue: valueAtPath(before, field) ?? null,
        newValue,
      });
    }
  }

  if (description && Array.isArray(description.removedFields)) {
    for (const field of description.removedFields) {
      if (IGNORED_FIELDS.has(field) || changedFields.has(field)) {
        continue;
      }

      changedFields.add(field);
      changes.push({
        field,
        oldValue: valueAtPath(before, field) ?? null,
        newValue: null,
      });
    }
  }

  if (description && Array.isArray(description.truncatedArrays)) {
    for (const truncatedArray of description.truncatedArrays) {
      const field = truncatedArray.field;
      if (IGNORED_FIELDS.has(field) || changedFields.has(field)) {
        continue;
      }

      changedFields.add(field);
      changes.push({
        field,
        oldValue: valueAtPath(before, field) ?? null,
        newValue: valueAtPath(team, field) ?? null,
      });
    }
  }

  if (changes.length === 0 && change.operationType === 'replace') {
    for (const field of TEAM_FIELDS) {
      const oldValue = before ? before[field] : undefined;
      const newValue = team[field];
      if (newValue === undefined || (before && isDeepStrictEqual(oldValue, newValue))) {
        continue;
      }

      changes.push({
        field,
        oldValue: oldValue ?? null,
        newValue,
      });
    }
  }

  return changes;
}

async function processTeamChange(change, io) {
  if (!change || !['update', 'replace'].includes(change.operationType)) {
    return;
  }

  let team = change.fullDocument;
  if (!team) {
    const teamId = change.documentKey && change.documentKey._id;
    if (!teamId) {
      return;
    }
    team = await Team.findById(teamId).lean();
  }
  if (!team) {
    return;
  }

  const changes = buildChanges(change, team);
  if (changes.length === 0) {
    return;
  }

  const notifications =
    await notificationService.notifySubscribersOfTeamChanges(team, changes, {
      eventId: JSON.stringify(change._id),
    });
  for (const notification of notifications) {
    if (!notification.userId) {
      throw new TypeError('A saved notification is missing its user ID.');
    }

    const userId = notification.userId.toString();
    const payload =
      typeof notification.toJSON === 'function'
        ? notification.toJSON()
        : notification;
    io.to(userId).emit('notification', payload);
  }
}

function startTeamChangeStream(io = getSocketServer()) {
  if (!io || typeof io.to !== 'function') {
    throw new Error('Initialize Socket.IO before starting the Team Change Stream.');
  }

  if (activeWatcher) {
    if (activeWatcher.io !== io) {
      throw new Error('The Team Change Stream is already running with another Socket.IO server.');
    }
    return activeWatcher;
  }

  let stream = null;
  let resumeToken = null;
  let reconnectTimer = null;
  let reconnectAttempt = 0;
  let reconnecting = false;
  let stopping = false;
  let processing = Promise.resolve();

  const watcher = {
    io,
    get stream() {
      return stream;
    },
    stop() {
      stopping = true;
      reconnecting = false;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }

      const currentStream = stream;
      stream = null;
      if (activeWatcher === watcher) {
        activeWatcher = null;
      }
      if (!currentStream) {
        return Promise.resolve();
      }

      try {
        return Promise.resolve(currentStream.close()).catch((error) => {
          console.error('Unable to close Team Change Stream:', error);
        });
      } catch (error) {
        console.error('Unable to close Team Change Stream:', error);
        return Promise.resolve();
      }
    },
  };

  function scheduleReconnect(sourceStream, error) {
    if (stopping || reconnecting || (sourceStream && sourceStream !== stream)) {
      return;
    }

    reconnecting = true;
    const failedStream = stream;
    stream = null;
    console.error('Team Change Stream failed; reconnecting:', error);

    if (failedStream) {
      try {
        Promise.resolve(failedStream.close()).catch((closeError) => {
          console.error('Unable to close failed Team Change Stream:', closeError);
        });
      } catch (closeError) {
        console.error('Unable to close failed Team Change Stream:', closeError);
      }
    }

    const delay = Math.min(500 * 2 ** reconnectAttempt, 30000);
    reconnectAttempt += 1;
    reconnectTimer = setTimeout(async () => {
      reconnectTimer = null;
      await processing;
      if (stopping) {
        return;
      }
      reconnecting = false;
      openStream();
    }, delay);
    if (typeof reconnectTimer.unref === 'function') {
      reconnectTimer.unref();
    }
  }

  function openStream() {
    if (stopping || reconnecting || stream) {
      return;
    }

    const options = {
      fullDocument: 'updateLookup',
      fullDocumentBeforeChange: 'whenAvailable',
    };
    if (resumeToken) {
      options.resumeAfter = resumeToken;
    }

    try {
      stream = Team.watch([], options);
    } catch (error) {
      scheduleReconnect(null, error);
      return;
    }

    const currentStream = stream;
    currentStream.on('change', (change) => {
      processing = processing
        .then(async () => {
          if (stopping || currentStream !== stream || reconnecting) {
            return;
          }
          await processTeamChange(change, io);
          if (change && change._id) {
            resumeToken = change._id;
          }
          reconnectAttempt = 0;
        })
        .catch((error) => {
          scheduleReconnect(currentStream, error);
        });
    });
    currentStream.on('error', (error) => {
      scheduleReconnect(currentStream, error);
    });
    currentStream.on('close', () => {
      scheduleReconnect(currentStream, new Error('Team Change Stream closed.'));
    });
  }

  activeWatcher = watcher;
  openStream();
  return watcher;
}

function stopTeamChangeStream() {
  return activeWatcher ? activeWatcher.stop() : Promise.resolve();
}

module.exports = {
  startTeamChangeStream,
  stopTeamChangeStream,
  watchTeamChanges: startTeamChangeStream,
};