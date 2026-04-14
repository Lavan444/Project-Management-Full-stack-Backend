const authService = require('../services/auth.service');
const activityService = require('../services/activity.service');

exports.register = async (req, res, next) => {
  try {
    const { user, token } = await authService.register(req.body);
    await activityService.createActivity({ userId: user._id, type: 'member_added', targetId: String(user._id), targetName: user.name });
    res.status(201).json({ success: true, message: 'Account created successfully.', data: { user, token } });
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { user, token } = await authService.login(req.body);
    res.json({ success: true, message: 'Login successful.', data: { user, token } });
  } catch (err) { next(err); }
};

exports.logout = async (req, res, next) => {
  try {
    await authService.logout(req.user._id);
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) { next(err); }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user._id);
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const origin = req.get('origin');
    const result = await authService.forgotPassword(req.body.email, origin);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { user, token } = await authService.resetPassword(req.body);
    res.json({ success: true, message: 'Password reset successful.', data: { user, token } });
  } catch (err) { next(err); }
};

exports.getResetTokenInfo = async (req, res, next) => {
  try {
    const info = await authService.getResetTokenInfo(req.params.token);
    res.json({ success: true, data: info });
  } catch (err) { next(err); }
};
