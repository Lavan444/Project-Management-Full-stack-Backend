const Project = require('../models/Project');
const Task = require('../models/Task');
const emailService = require('./email.service');
const logger = require('../config/logger');

const getFilteredQuery = (user) => {
  // Super Admin and Admin see all projects across the system
  if (user.role === 'Super Admin' || user.role === 'Admin') return {};
  // Manager and others: only projects they are a member of
  return { members: user._id };
};

const createProject = async (data, user) => {
  let orgId = user.role !== 'Super Admin' ? user.organizationId : data.organizationId;
  if (orgId === '') orgId = null;

  // Check for duplicate name in same organization
  const existing = await Project.findOne({ name: data.name, organizationId: orgId });
  if (existing) {
    const err = new Error(`A project with the name "${data.name}" already exists.`);
    err.statusCode = 400;
    throw err;
  }

  const project = await Project.create({
    ...data,
    organizationId: orgId,
    members: [...new Set([...(data.members || []), String(user._id)])],
  });
  
  // Notify new members (excluding the creator)
  if (data.members?.length) {
    const User = require('../models/User');
    for (const mId of data.members) {
      if (String(mId) !== String(user._id)) {
        User.findById(mId).then(u => {
          if (u && u.email) emailService.sendProjectAssignmentEmail(u, project).catch(console.error);
        });
      }
    }
  }

  return project.populate('members', 'name email avatar role status');
};

const getProjects = async (user) => {
  const query = getFilteredQuery(user);
  return Project.find(query)
    .populate('members', 'name email avatar role status')
    .sort({ createdAt: -1 });
};

const getProject = async (projectId, user) => {
  const query = { _id: projectId, ...getFilteredQuery(user) };
  const project = await Project.findOne(query).populate('members', 'name email avatar role status');
  if (!project) {
    const err = new Error('Project not found or access denied.');
    err.statusCode = 404;
    throw err;
  }
  return project;
};

const updateProject = async (projectId, data, user) => {
  if (data.organizationId === '') data.organizationId = null;

  const project = await getProject(projectId, user);
  // Only Admin+ can update
  if (user.role === 'Employee') {
    const err = new Error('Permission denied.');
    err.statusCode = 403;
    throw err;
  }
  Object.assign(project, data);
  await project.save();
  return project.populate('members', 'name email avatar role status');
};

const deleteProject = async (projectId, user) => {
  const project = await getProject(projectId, user);
  if (user.role === 'Employee') {
    const err = new Error('Permission denied.');
    err.statusCode = 403;
    throw err;
  }
  // Delete associated tasks
  await Task.deleteMany({ projectId });
  await project.deleteOne();
  return { message: 'Project deleted successfully.' };
};

const addMember = async (projectId, userId, user) => {
  if (user.role === 'Employee') {
    const err = new Error('Permission denied. Only admins or managers can add members.');
    err.statusCode = 403;
    throw err;
  }
  const project = await getProject(projectId, user);
  const isAlreadyMember = project.members.some(m => String(m._id || m) === String(userId));
  if (!isAlreadyMember) {
    project.members.push(userId);
    await project.save();
    
    // Notify the new member
    const User = require('../models/User');
    User.findById(userId).then(u => {
      if (u && u.email) emailService.sendProjectAssignmentEmail(u, project).catch(console.error);
    });
  }
  return project.populate('members', 'name email avatar role status');
};

const removeMember = async (projectId, memberId, user) => {
  if (user.role === 'Employee') {
    const err = new Error('Permission denied. Only admins or managers can remove members.');
    err.statusCode = 403;
    throw err;
  }
  const project = await getProject(projectId, user);
  project.members = project.members.filter(m => String(m) !== String(memberId));
  await project.save();
  return project.populate('members', 'name email avatar role status');
};

const getProjectFiles = async (projectId, user) => {
  const project = await getProject(projectId, user);
  return project.files;
};

const uploadFile = async (projectId, fileData, user) => {
  const project = await getProject(projectId, user);
  project.files.push({ ...fileData, uploadedBy: user._id });
  await project.save();
  return project.files[project.files.length - 1];
};

const deleteFile = async (projectId, fileId, user) => {
  const project = await getProject(projectId, user);
  const file = project.files.id(fileId);
  if (!file) {
    const err = new Error('File not found.');
    err.statusCode = 404;
    throw err;
  }

  // Permission check: Admin+ can delete anything. Uploader can delete within 7 mins.
  const isAdmin = user.role === 'Super Admin' || user.role === 'Admin' || user.role === 'Manager';
  const isUploader = String(file.uploadedBy) === String(user._id);
  const now = new Date();
  const uploadedAt = new Date(file.createdAt);
  const diffMinutes = (now - uploadedAt) / (1000 * 60);

  if (!isAdmin) {
    if (!isUploader) {
      const err = new Error('Permission denied. Only the uploader or an admin can delete this file.');
      err.statusCode = 403;
      throw err;
    }
    if (diffMinutes > 7) {
      const err = new Error('Permission denied. Files can only be deleted by the uploader within 7 minutes.');
      err.statusCode = 403;
      throw err;
    }
  }

  project.files.pull(fileId);
  await project.save();
  return { message: 'File deleted.' };
};

const getProjectChat = async (projectId, user) => {
  const project = await getProject(projectId, user);
  return project.chats;
};

const sendChatMessage = async (projectId, text, user) => {
  const project = await getProject(projectId, user);
  // Members only
  const isMember = project.members.some(m => String(m._id || m) === String(user._id)) || user.role === 'Super Admin';
  if (!isMember) {
    const err = new Error('You must be a project member to send messages.');
    err.statusCode = 403;
    throw err;
  }
  project.chats.push({ userId: user._id, text });
  await project.save();
  const populated = await project.populate('chats.userId', 'name avatar');

  // Handle Mentions
  const mentions = text.match(/@([^@\s,?!.:;]+(?:\s[^@\s,?!.:;]+)?)/g); 
  if (mentions) {
    for (const mention of mentions) {
      const fullMentionName = mention.substring(1).toLowerCase();
      const firstWord = fullMentionName.split(' ')[0];
      
      // Try exact match first (for names with spaces), then first word
      const mentionedUser = project.members.find(m => 
        m.name.toLowerCase() === fullMentionName || 
        m.name.toLowerCase().split(' ')[0] === firstWord
      );

      if (mentionedUser && mentionedUser.email && String(mentionedUser._id) !== String(user._id)) {
        emailService.sendChatMentionEmail(mentionedUser, project.name, text, user.name).catch(err => logger.error(`Email failure: ${err.message}`));
      }
    }
  }

  return populated.chats[populated.chats.length - 1];
};

const getProjectActivity = async (projectId, user) => {
  const Activity = require('../models/Activity');
  await getProject(projectId, user); // access check
  return Activity.find({ projectId })
    .populate('userId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(50);
};

module.exports = {
  createProject, getProjects, getProject, updateProject, deleteProject,
  addMember, removeMember,
  getProjectFiles, uploadFile, deleteFile,
  getProjectChat, sendChatMessage,
  getProjectActivity,
};
