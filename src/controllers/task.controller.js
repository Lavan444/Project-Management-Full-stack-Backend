const taskService = require('../services/task.service');
const activityService = require('../services/activity.service');

exports.createTask = async (req, res, next) => {
  try {
    const task = await taskService.createTask(
      req.params.projectId,
      req.body,
      req.user
    );

    await activityService.createActivity({
      userId: req.user._id,
      type: 'task_created',
      targetId: String(task._id),
      targetName: task.title,
      projectId: req.params.projectId
    });

    // ? SOCKET FIX (inside try)
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${req.params.projectId}`).emit('task_created', {
        task,
        projectId: req.params.projectId
      });
    }

    res.status(201).json({
      success: true,
      message: 'Task created.',
      data: task
    });

  } catch (err) {
    next(err);
  }
};


exports.getTasks = async (req, res, next) => {
  try {
    const tasks = await taskService.getTasks(req.user, req.params.projectId);
    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) { next(err); }
};

exports.getTask = async (req, res, next) => {
  try {
    const task = await taskService.getTask(req.params.id || req.params.taskId, req.params.projectId, req.user);
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
};

exports.updateTask = async (req, res, next) => {
  try {
    const task = await taskService.updateTask(req.params.id || req.params.taskId, req.params.projectId, req.body, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'task_updated', targetId: String(task._id), targetName: task.title, projectId: req.params.projectId });
    const io = req.app.get('io');
    if (io) io.to(`project:${req.params.projectId}`).emit('task_updated', { projectId: req.params.projectId, task });
    res.json({ success: true, message: 'Task updated.', data: task });
  } catch (err) { next(err); }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const result = await taskService.deleteTask(
      req.params.id || req.params.taskId,
      req.params.projectId,
      req.user
    );

    await activityService.createActivity({
      userId: req.user._id,
      type: 'task_deleted',
      targetId: req.params.id || req.params.taskId,
      targetName: 'Task',
      projectId: req.params.projectId
    });

    // ? FIXED (inside try)
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${req.params.projectId}`).emit('task_deleted', {
        taskId: req.params.id || req.params.taskId,
        projectId: req.params.projectId
      });
    }

    res.json({ success: true, ...result });

  } catch (err) {
    next(err);
  }
};

exports.updateTaskStatus = async (req, res, next) => {
  try {
    const task = await taskService.updateTaskStatus(req.params.taskId, req.params.projectId, req.body.status, req.user);
    const type = req.body.status === 'done' ? 'task_completed' : 'task_updated';
    await activityService.createActivity({ userId: req.user._id, type, targetId: String(task._id), targetName: task.title, projectId: req.params.projectId });
    const io = req.app.get('io');
    if (io) io.to(`project:${req.params.projectId}`).emit('task_status_updated', { taskId: task._id, status: task.status, projectId: req.params.projectId });
    res.json({ success: true, message: 'Task status updated.', data: task });
  } catch (err) { next(err); }
};

exports.addComment = async (req, res, next) => {
  try {
    const comment = await taskService.addComment(req.params.taskId, req.params.projectId, req.body.text, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'comment_added', targetId: req.params.taskId, targetName: 'Task', projectId: req.params.projectId });
    res.status(201).json({ success: true, data: comment });
  } catch (err) { next(err); }
};

exports.deleteComment = async (req, res, next) => {
  try {
    const result = await taskService.deleteComment(req.params.taskId, req.params.projectId, req.params.commentId, req.user);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

exports.addAttachment = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const fileData = {
      name: req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      type: req.file.mimetype,
      size: `${(req.file.size / 1024).toFixed(1)} KB`,
    };
    const attachment = await taskService.addAttachment(req.params.taskId, req.params.projectId, fileData, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'file_uploaded', targetId: req.params.taskId, targetName: fileData.name, projectId: req.params.projectId });
    res.status(201).json({ success: true, data: attachment });
  } catch (err) { next(err); }
};

exports.deleteAttachment = async (req, res, next) => {
  try {
    const result = await taskService.deleteAttachment(req.params.taskId, req.params.projectId, req.params.attachId, req.user);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

// Global tasks endpoint (used by Tasks.tsx page)
exports.getAllTasks = async (req, res, next) => {
  try {
    const tasks = await taskService.getTasks(req.user);
    res.json({ success: true, count: tasks.length, data: tasks });
  } catch (err) { next(err); }
};
