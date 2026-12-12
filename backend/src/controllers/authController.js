const jwt = require('jsonwebtoken');
const User = require('../models/User');

function handleAuthError(error, res, next) {
  if (error.code === 11000) {
    return res.status(409).json({ message: 'Username or email is already in use.' });
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }

  return next(error);
}

async function registerUser(req, res, next) {
  const { username, email, password } = req.body || {};
  if (
    typeof username !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    return res
      .status(400)
      .json({ message: 'Username, email, and password are required.' });
  }

  try {
    const user = await User.create({
      username,
      email,
      password,
      role: 'user',
    });

    return res.status(201).json({ user: user.toJSON() });
  } catch (error) {
    return handleAuthError(error, res, next);
  }
}

async function loginUser(req, res, next) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ message: 'Authentication is unavailable.' });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      '+password'
    );
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.status(200).json({ token, user: user.toJSON() });
  } catch (error) {
    return handleAuthError(error, res, next);
  }
}

module.exports = {
  registerUser,
  loginUser,
  register: registerUser,
  login: loginUser,
};