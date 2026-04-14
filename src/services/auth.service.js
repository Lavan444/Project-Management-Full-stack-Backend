const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const Organization = require('../models/Organization');
const emailService = require('./email.service');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

const register = async ({ name, email, password, role, organizationId, department }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    const error = new Error('An account with this email already exists.');
    error.statusCode = 409;
    throw error;
  }

  // For non-Super Admin, ensure org exists or create a default one
  let orgId = organizationId || null;
  if (!orgId && role !== 'Super Admin') {
    const org = await Organization.create({ name: `${name}'s Organization` });
    orgId = org._id;
  }

  const user = await User.create({ name, email, password, role, organizationId: orgId, department, status: 'online' });
  const token = generateToken(user._id);
  return { user, token };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401;
    throw error;
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401;
    throw error;
  }

  user.status = 'online';
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id);
  return { user, token };
};

const logout = async (userId) => {
  await User.findByIdAndUpdate(userId, { status: 'offline' });
};

const getMe = async (userId) => {
  return User.findById(userId).populate('organizationId');
};

const forgotPassword = async (email, origin) => {
  const user = await User.findOne({ email });
  if (!user) {
    // Don't reveal user existence
    return { message: 'If that email exists, a reset link has been sent.' };
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 mins
  await user.save({ validateBeforeSave: false });

  // Send email with resetToken
  await emailService.sendResetPasswordEmail(user.email, resetToken, origin);

  return { message: 'If that email exists, a reset link has been sent.' };
};

const resetPassword = async ({ token, password }) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    const error = new Error('Token is invalid or has expired.');
    error.statusCode = 400;
    throw error;
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  const jwtToken = generateToken(user._id);
  return { user, token: jwtToken };
};

const getResetTokenInfo = async (token) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    const error = new Error('Token is invalid or has expired.');
    error.statusCode = 400;
    throw error;
  }

  return { name: user.name, email: user.email };
};

module.exports = { register, login, logout, getMe, forgotPassword, resetPassword, getResetTokenInfo };
