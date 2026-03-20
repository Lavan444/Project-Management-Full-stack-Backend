const activityService = require('../services/activity.service');

exports.getActivities = async (req, res, next) => {
  try {
    const activities = await activityService.getActivities(req.user);
    res.json({ success: true, count: activities.length, data: activities });
  } catch (err) { next(err); }
};

exports.getProjectActivities = async (req, res, next) => {
  try {
    const activities = await activityService.getProjectActivities(req.params.projectId, req.user);
    res.json({ success: true, data: activities });
  } catch (err) { next(err); }
};
