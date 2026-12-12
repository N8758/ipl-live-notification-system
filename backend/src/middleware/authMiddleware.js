const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

async function authMiddleware(req, res, next) {
  const authorization = req.get('Authorization');
  const tokenMatch = authorization && authorization.match(/^Bearer\s+(\S+)$/i);

  if (!tokenMatch) {
    return res.status(401).json({ message: 'A valid Bearer token is required.' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(new Error('JWT_SECRET is not configured.'));
  }

  let decoded;
  try {
    decoded = jwt.verify(tokenMatch[1], secret);
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      return res.status(401).json({ message: 'Invalid or expired token.' });
    }

    return next(error);
  }

  const userId =
    decoded &&
    typeof decoded === 'object' &&
    (decoded.userId || decoded.id || decoded._id || decoded.sub);

  if (typeof userId !== 'string' || !mongoose.isValidObjectId(userId)) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }

  const user = await User.findById(userId).select('username email role');
  if (!user) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }

  req.user = {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role,
  };

  return next();
}

module.exports = authMiddleware;