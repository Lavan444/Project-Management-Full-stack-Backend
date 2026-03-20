const Task = require('../models/Task');
const Project = require('../models/Project');

const assertProjectAccess = async (projectId, user) => {
  let query = { _id: projectId };
  if (user.role === 'Admin') query.organizationId = user.organizationId;
  else if (user.role === 'Employee') query.members = user._id;
  const p = await Project.findOne(query);
  if (!p) {
    const err = new Error('Project not found or access denied.');
    err.statusCode = 404;
    throw err;
  }
  return p;
};

const getTaskFilter = (user) => {
  if (user.role === 'Super Admin') return {};
  if (user.role === 'Admin') {
    // tasks in org projects only — handled at route level via projectId scope
    return {};
  }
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

  return task.populate([
    { path: 'assigneeId', select: 'name email avatar' },
    { path: 'assigneeIds', select: 'name email avatar' },
    { path: 'comments.userId', select: 'name avatar' },
  ]);
};

const getTasks = async (user, projectId) => {
  const filter = projectId ? { projectId } : {};
  const roleFilter = user.role === 'Employee'
    ? { $or: [{ assigneeId: user._id }, { assigneeIds: user._id }] }
    : {};

  // For admin scoped to org, ensure projectId filter via project lookup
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
  Object.assign(task, data);
  await task.save();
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

const addAttachment = async (taskId, projectId, fileData) => {
  const task = await Task.findOne({ _id: taskId, projectId });
  if (!task) { const err = new Error('Task not found.'); err.statusCode = 404; throw err; }
  task.attachments.push(fileData);
  await task.save();
  return task.attachments[task.attachments.length - 1];
};

const deleteAttachment = async (taskId, projectId, attachId, user) => {
  const task = await Task.findOne({ _id: taskId, projectId });
  if (!task) { const err = new Error('Task not found.'); err.statusCode = 404; throw err; }
  task.attachments.pull(attachId);
  await task.save();
  return { message: 'Attachment deleted.' };
};

module.exports = {
  createTask, getTasks, getTask, updateTask, deleteTask,
  updateTaskStatus, addComment, deleteComment,
  addAttachment, deleteAttachment,
};
