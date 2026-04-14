const userService = require('../services/user.service');
const activityService = require('../services/activity.service');

exports.createUser = async (req, res, next) => {
  try {
    const origin = req.get('origin');
    const user = await userService.createUser(req.body, origin);
    await activityService.createActivity({ userId: req.user._id, type: 'member_added', targetId: String(user._id), targetName: user.name });
    res.status(201).json({ success: true, message: 'User created and invitation sent.', data: user });
  } catch (err) { next(err); }
};

exports.getUsers = async (req, res, next) => {
  try {
    const users = await userService.getUsers(req.user);
    res.json({ success: true, count: users.length, data: users });
  } catch (err) { next(err); }
};

exports.getUser = async (req, res, next) => {
  try {
    const user = await userService.getUser(req.params.id, req.user);
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await userService.updateUser(req.params.id, req.body, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'member_updated', targetId: String(user._id), targetName: user.name });
    res.json({ success: true, message: 'User updated.', data: user });
  } catch (err) { next(err); }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const result = await userService.deleteUser(req.params.id, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'member_deleted', targetId: req.params.id, targetName: 'User' });
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const user = await userService.updateProfile(req.user._id, req.body);
    res.json({ success: true, message: 'Profile updated.', data: user });
  } catch (err) { next(err); }
};

exports.updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const avatarUrl = `/uploads/${req.file.filename}`;
    const user = await userService.updateAvatar(req.user._id, avatarUrl);
    res.json({ success: true, message: 'Avatar updated.', data: user });
  } catch (err) { next(err); }
};
