const Activity = require('../models/Activity');
const Project = require('../models/Project');

const createActivity = async ({ userId, type, targetId, targetName, projectId = null }) => {
  return Activity.create({ userId, type, targetId, targetName, projectId });
};

const getActivities = async (user) => {
  let query = {};
  if (user.role !== 'Super Admin') {
    const visibleProjects = await Project.find(
      user.role === 'Admin'
        ? { organizationId: user.organizationId }
        : { members: user._id }
    ).select('_id');
    const ids = visibleProjects.map(p => p._id);
    query = {
      $or: [
        { projectId: { $in: ids } },
        { userId: user._id },
      ],
    };
  }
  return Activity.find(query)
    .populate('userId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(100);
};

const getProjectActivities = async (projectId, user) => {
  return Activity.find({ projectId })
    .populate('userId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(50);
};

module.exports = { createActivity, getActivities, getProjectActivities };
