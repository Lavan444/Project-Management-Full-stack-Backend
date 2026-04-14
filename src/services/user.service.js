const crypto = require('crypto');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const emailService = require('./email.service');

const getVisibleUserQuery = async (requestingUser) => {
  if (requestingUser.role === 'Super Admin' || requestingUser.role === 'Manager') return {};
  
  // Admin and Manager: See everyone in their organization AND anyone without an organization
  if (requestingUser.role === 'Admin' || requestingUser.role === 'Manager') {
    // If the Manager doesn't have an organizationId, let them see everyone
    if (!requestingUser.organizationId) return {};
    
    return { 
      $or: [
        { organizationId: requestingUser.organizationId },
        { organizationId: null },
        { organizationId: { $exists: false } }
      ]
    };
  }

  // Employees: Only see members of projects they belong to
  const visibleProjects = await Project.find({ members: requestingUser._id }).select('members');
  const memberIds = [...new Set(visibleProjects.flatMap(p => p.members.map(String)))];

  return {
    $or: [
      { organizationId: requestingUser.organizationId },
      { _id: { $in: memberIds } },
    ],
  };
};

const createUser = async (data, origin) => {
  if (data.organizationId === '') data.organizationId = null;
  
  const user = await User.create(data);

  // Generate invitation/reset token
  const inviteToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = crypto.createHash('sha256').update(inviteToken).digest('hex');
  user.passwordResetExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  await user.save({ validateBeforeSave: false });

  // Send invitation email
  try {
    await emailService.sendInvitationEmail(user.email, user.name, inviteToken, origin);
  } catch (err) {
    console.error('Failed to send invitation email:', err.message);
    // We don't throw here to avoid failing the user creation if email fails, 
    // but in a real app you might want to handle this better.
  }

  return user;
};

const getUsers = async (requestingUser) => {
  const query = await getVisibleUserQuery(requestingUser);
  return User.find(query).select('-password').sort({ name: 1 });
};

const getUser = async (userId, requestingUser) => {
  const query = await getVisibleUserQuery(requestingUser);
  query._id = userId;
  const user = await User.findOne(query).select('-password');
  if (!user) {
    const err = new Error('User not found or access denied.'); err.statusCode = 404; throw err;
  }
  return user;
};

const updateUser = async (userId, data, requestingUser) => {
  const user = await User.findById(userId);
  if (!user) { const err = new Error('User not found.'); err.statusCode = 404; throw err; }

  // Only Super Admin can change roles to Super Admin
  if (data.role === 'Super Admin' && requestingUser.role !== 'Super Admin') {
    const err = new Error('Only Super Admin can assign Super Admin role.'); err.statusCode = 403; throw err;
  }

  if (data.organizationId === '') data.organizationId = null;

  Object.assign(user, data);
  await user.save();
  return user;
};

const deleteUser = async (userId, requestingUser) => {
  const user = await User.findById(userId);
  if (!user) { const err = new Error('User not found.'); err.statusCode = 404; throw err; }

  // Unassign from tasks and remove from project members
  await Task.updateMany({ assigneeId: userId }, { $unset: { assigneeId: '' } });
  await Task.updateMany({ assigneeIds: userId }, { $pull: { assigneeIds: userId } });
  await Project.updateMany({ members: userId }, { $pull: { members: userId } });
  await user.deleteOne();
  return { message: 'User deleted and unassigned from all tasks and projects.' };
};

const updateProfile = async (userId, data) => {
  const user = await User.findById(userId).select('+password');
  if (!user) { const err = new Error('User not found.'); err.statusCode = 404; throw err; }

  if (data.currentPassword && data.newPassword) {
    const isMatch = await user.comparePassword(data.currentPassword);
    if (!isMatch) {
      const err = new Error('Current password is incorrect.'); err.statusCode = 400; throw err;
    }
    user.password = data.newPassword;
  }

  if (data.name) user.name = data.name;
  if (data.department !== undefined) user.department = data.department;
  if (data.timezone) user.timezone = data.timezone;

  await user.save();
  return user;
};

const updateAvatar = async (userId, avatarUrl) => {
  const user = await User.findByIdAndUpdate(userId, { avatar: avatarUrl }, { new: true });
  if (!user) { const err = new Error('User not found.'); err.statusCode = 404; throw err; }
  return user;
};

module.exports = { createUser, getUsers, getUser, updateUser, deleteUser, updateProfile, updateAvatar };
