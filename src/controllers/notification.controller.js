const notificationService = require('../services/notification.service');

exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = await notificationService.getNotifications(req.user._id);
    res.json({ success: true, count: notifications.length, data: notifications });
  } catch (err) { next(err); }
};

exports.markRead = async (req, res, next) => {
  try {
    const notif = await notificationService.markRead(req.params.id, req.user._id);
    res.json({ success: true, data: notif });
  } catch (err) { next(err); }
};

exports.markAllRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAllRead(req.user._id);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

exports.deleteNotification = async (req, res, next) => {
  try {
    const result = await notificationService.deleteNotification(req.params.id, req.user._id);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};
