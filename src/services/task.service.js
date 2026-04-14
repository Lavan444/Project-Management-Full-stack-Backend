const Task = require('../models/Task');
const Project = require('../models/Project');
const emailService = require('./email.service');
const logger = require('../config/logger');
const User = require('../models/User');

const assertProjectAccess = async (projectId, user) => {
  let query = { _id: projectId };
  if (user.role === 'Super Admin' || user.role === 'Admin') return await Project.findById(projectId);
  query.members = user._id; // Manager and others: must be a project member
  
  const p = await Project.findOne(query);
  if (!p) {
    const err = new Error('Project not found or access denied.');
    err.statusCode = 404;
    throw err;
  }
  return p;
};

const getTaskFilter = (user) => {
  if (user.role === 'Super Admin' || user.role === 'Admin') return {};
  // Employee: only assigned tasks
  return { $or: [{ assigneeId: user._id }, { assigneeIds: user._id }] };
};

const createTask = async (projectId, data, user) => {
  await assertProjectAccess(projectId, user);
  const task = await Task.create({ ...data, projectId });

  // Auto-add assignees to project members
  const assignees = data.assigneeIds?.length ? data.assigneeIds : (data.assigneeId ? [data.assigneeId] : []);
  if (assignees.length) {
    await Project.findByIdAndUpdate(projectId, {
      $addToSet: { members: { $each: assignees } },
    });
  }

  // Send assignment emails
  const project = await Project.findById(projectId);
  const populatedTask = await task.populate([
    { path: 'assigneeId', select: 'name email' },
    { path: 'assigneeIds', select: 'name email' },
  ]);

  const allAssignees = [];
  if (populatedTask.assigneeId) allAssignees.push(populatedTask.assigneeId);
  if (populatedTask.assigneeIds?.length) allAssignees.push(...populatedTask.assigneeIds);

  for (const assignee of allAssignees) {
    if (assignee.email) {
      emailService.sendTaskAssignmentEmail(assignee, populatedTask, project.name).catch(console.error);
    }
  }

  return task.populate([
    { path: 'assigneeId', select: 'name email avatar' },
    { path: 'assigneeIds', select: 'name email avatar' },
    { path: 'comments.userId', select: 'name avatar' },
  ]);
};

const getTasks = async (user, projectId) => {
  const filter = projectId ? { projectId } : {};
  let roleFilter = {};

  if (user.role === 'Super Admin' || user.role === 'Admin') {
    // sees everything across the system
  } else {
    // Manager, Employee, etc: must be a member of the project
    if (!projectId) {
      const myProjects = await Project.find({ members: user._id }).select('_id');
      filter.projectId = { $in: myProjects.map(p => p._id) };
    }

    // Employees also only see tasks they are assigned to
    if (user.role === 'Employee') {
      roleFilter = { $or: [{ assigneeId: user._id }, { assigneeIds: user._id }] };
    }
  }

  return Task.find({ ...filter, ...roleFilter })
    .populate('assigneeId', 'name email avatar')
    .populate('assigneeIds', 'name email avatar')
    .populate('comments.userId', 'name avatar')
    .sort({ createdAt: -1 });
};

const getTask = async (taskId, projectId, user) => {
  const filter = { _id: taskId };
  if (projectId) filter.projectId = projectId;

  const task = await Task.findOne(filter)
    .populate('assigneeId', 'name email avatar')
    .populate('assigneeIds', 'name email avatar')
    .populate('comments.userId', 'name avatar');

  if (!task) {
    const err = new Error('Task not found.');
    err.statusCode = 404;
    throw err;
  }

  // Employee can only see their own tasks
  if (user.role === 'Employee') {
    const isAssigned = String(task.assigneeId?._id) === String(user._id) ||
      task.assigneeIds.some(a => String(a._id) === String(user._id));
    if (!isAssigned) {
      const err = new Error('Access denied.');
      err.statusCode = 403;
      throw err;
    }
  }
  return task;
};

const updateTask = async (taskId, projectId, data, user) => {
  const task = await getTask(taskId, projectId, user);
  const oldAssignees = [];
  if (task.assigneeId) oldAssignees.push(String(task.assigneeId._id || task.assigneeId));
  if (task.assigneeIds?.length) oldAssignees.push(...task.assigneeIds.map(a => String(a._id || a)));

  Object.assign(task, data);
  await task.save();

  // Send assignment emails to NEW assignees
  const project = await Project.findById(projectId);
  const populatedTask = await task.populate([
    { path: 'assigneeId', select: 'name email' },
    { path: 'assigneeIds', select: 'name email' },
  ]);

  const currentAssignees = [];
  if (populatedTask.assigneeId) currentAssignees.push(populatedTask.assigneeId);
  if (populatedTask.assigneeIds?.length) currentAssignees.push(...populatedTask.assigneeIds);

  for (const assignee of currentAssignees) {
    if (assignee.email && !oldAssignees.includes(String(assignee._id))) {
      emailService.sendTaskAssignmentEmail(assignee, populatedTask, project.name).catch(console.error);
    }
  }
  return task.populate([
    { path: 'assigneeId', select: 'name email avatar' },
    { path: 'assigneeIds', select: 'name email avatar' },
  ]);
};

const deleteTask = async (taskId, projectId, user) => {
  const task = await getTask(taskId, projectId, user);
  if (user.role === 'Employee') {
    const err = new Error('Permission denied.'); err.statusCode = 403; throw err;
  }
  await task.deleteOne();
  return { message: 'Task deleted.' };
};

const updateTaskStatus = async (taskId, projectId, status, user) => {
  const task = await getTask(taskId, projectId, user);
  task.status = status;
  await task.save();

  // Notify assignee(s) if updated by someone else
  const project = await Project.findById(projectId);
  const populatedTask = await task.populate([
    { path: 'assigneeId', select: 'name email' },
    { path: 'assigneeIds', select: 'name email' },
  ]);

  const allAssignees = [];
  if (populatedTask.assigneeId) allAssignees.push(populatedTask.assigneeId);
  if (populatedTask.assigneeIds?.length) allAssignees.push(...populatedTask.assigneeIds);

  // Also notify the creator if they're not in the list already
  const creator = await User.findById(task.createdBy).select('name email');
  if (creator && !allAssignees.some(a => String(a._id) === String(creator._id))) {
    allAssignees.push(creator);
  }

  for (const person of allAssignees) {
    if (person && person.email && String(person._id) !== String(user._id)) {
      emailService.sendTaskStatusUpdateEmail(person, populatedTask, status, user.name).catch(err => logger.error(`Status email failure: ${err.message}`));
    }
  }

  return task;
};

const addComment = async (taskId, projectId, text, user) => {
  const task = await Task.findOne({ _id: taskId, projectId });
  if (!task) { const err = new Error('Task not found.'); err.statusCode = 404; throw err; }
  task.comments.push({ userId: user._id, text });
  await task.save();
  const populated = await task.populate('comments.userId', 'name avatar');
  return populated.comments[populated.comments.length - 1];
};

const deleteComment = async (taskId, projectId, commentId, user) => {
  const task = await Task.findOne({ _id: taskId, projectId });
  if (!task) { const err = new Error('Task not found.'); err.statusCode = 404; throw err; }
  const comment = task.comments.id(commentId);
  if (!comment) { const err = new Error('Comment not found.'); err.statusCode = 404; throw err; }
  if (String(comment.userId) !== String(user._id) && user.role !== 'Super Admin' && user.role !== 'Admin') {
    const err = new Error('You can only delete your own comments.'); err.statusCode = 403; throw err;
  }
  task.comments.pull(commentId);
  await task.save();
  return { message: 'Comment deleted.' };
};

const addAttachment = async (taskId, projectId, fileData, user) => {
  const task = await Task.findOne({ _id: taskId, projectId });
  if (!task) { const err = new Error('Task not found.'); err.statusCode = 404; throw err; }
  task.attachments.push({ ...fileData, uploadedBy: user._id });
  await task.save();
  return task.attachments[task.attachments.length - 1];
};

const deleteAttachment = async (taskId, projectId, attachId, user) => {
  const task = await Task.findOne({ _id: taskId, projectId });
  if (!task) { const err = new Error('Task not found.'); err.statusCode = 404; throw err; }

  const attachment = task.attachments.id(attachId);
  if (!attachment) {
    const err = new Error('Attachment not found.');
    err.statusCode = 404;
    throw err;
  }

  // Permission check: Admin+ can delete anything. Uploader can delete within 7 mins.
  const isAdmin = user.role === 'Super Admin' || user.role === 'Admin';
  const isUploader = String(attachment.uploadedBy) === String(user._id);
  const now = new Date();
  const uploadedAt = new Date(attachment.createdAt);
  const diffMinutes = (now - uploadedAt) / (1000 * 60);

  if (!isAdmin) {
    if (!isUploader) {
      const err = new Error('Permission denied. Only the uploader or an admin can delete this attachment.');
      err.statusCode = 403;
      throw err;
    }
    if (diffMinutes > 7) {
      const err = new Error('Permission denied. Attachments can only be deleted by the uploader within 7 minutes.');
      err.statusCode = 403;
      throw err;
    }
  }

  task.attachments.pull(attachId);
  await task.save();
  return { message: 'Attachment deleted.' };
};

module.exports = {
  createTask, getTasks, getTask, updateTask, deleteTask,
  updateTaskStatus, addComment, deleteComment,
  addAttachment, deleteAttachment,
};
