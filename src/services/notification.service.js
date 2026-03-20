const Notification = require('../models/Notification');

const createNotification = async ({ userId, title, message, type = 'info', category = 'system' }) => {
  return Notification.create({ userId, title, message, type, category });
};

const getNotifications = async (userId) => {
  return Notification.find({ userId }).sort({ createdAt: -1 }).limit(50);
};

const markRead = async (notificationId, userId) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { read: true },
    { new: true }
  );
  if (!notif) { const err = new Error('Notification not found.'); err.statusCode = 404; throw err; }
  return notif;
};

const markAllRead = async (userId) => {
  await Notification.updateMany({ userId, read: false }, { read: true });
  return { message: 'All notifications marked as read.' };
};

const deleteNotification = async (notificationId, userId) => {
  const notif = await Notification.findOneAndDelete({ _id: notificationId, userId });
  if (!notif) { const err = new Error('Notification not found.'); err.statusCode = 404; throw err; }
  return { message: 'Notification deleted.' };
};

module.exports = { createNotification, getNotifications, markRead, markAllRead, deleteNotification };
