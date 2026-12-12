const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

let socketServer;
let attachedHttpServer;

function getHandshakeToken(socket) {
  const authToken = socket.handshake.auth && socket.handshake.auth.token;
  const authorization = socket.handshake.headers.authorization;
  const value = typeof authToken === 'string' ? authToken : authorization;

  if (typeof value !== 'string') {
    return null;
  }

  const match = value.match(/^(?:Bearer\s+)?(\S+)$/i);
  return match ? match[1] : null;
}

async function authenticateSocket(socket, next) {
  const token = getHandshakeToken(socket);
  if (!token) {
    return next(new Error('Authentication required.'));
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new Error('Socket authentication is not configured.'));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch (_error) {
    return next(new Error('Invalid or expired token.'));
  }

  const userId =
    decoded &&
    typeof decoded === 'object' &&
    (decoded.userId || decoded.id || decoded._id || decoded.sub);
  if (typeof userId !== 'string' || !mongoose.isValidObjectId(userId)) {
    return next(new Error('Invalid or expired token.'));
  }

  try {
    const user = await User.findById(userId).select('username email role');
    if (!user) {
      return next(new Error('Invalid or expired token.'));
    }

    socket.data.user = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
    };
    socket.data.userId = user._id.toString();
    return next();
  } catch (error) {
    return next(error);
  }
}

function initializeSocketServer(httpServer, options = {}) {
  if (!httpServer || typeof httpServer.on !== 'function') {
    throw new TypeError('An HTTP server is required to initialize Socket.IO.');
  }

  if (socketServer) {
    if (attachedHttpServer !== httpServer) {
      throw new Error('Socket.IO is already initialized for another HTTP server.');
    }
    return socketServer;
  }

  socketServer = new Server(httpServer, options);
  attachedHttpServer = httpServer;
  socketServer.use(authenticateSocket);
  socketServer.on('connection', (socket) => {
    const userId = socket.data.userId;

    Promise.resolve(socket.join(userId)).catch((error) => {
      console.error('Unable to join authenticated socket room:', error);
      socket.disconnect(true);
    });

    socket.on('disconnect', () => {
      socket.data.user = null;
      socket.data.userId = null;
    });
  });

  return socketServer;
}

function getSocketServer() {
  return socketServer;
}

module.exports = { initializeSocketServer, getSocketServer };