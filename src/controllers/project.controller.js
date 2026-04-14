const projectService = require('../services/project.service');
const activityService = require('../services/activity.service');
const path = require('path');

exports.createProject = async (req, res, next) => {
  try {
    const project = await projectService.createProject(req.body, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'project_created', targetId: String(project._id), targetName: project.name, projectId: project._id });

    res.status(201).json({ success: true, message: 'Project created.', data: project });
    
    // Socket.io emission
    const io = req.app.get('io');
    if (io) io.emit('project_created', { project });

  } catch (err) { next(err); }
};

exports.getProjects = async (req, res, next) => {
  try {
    const projects = await projectService.getProjects(req.user);
    res.json({ success: true, count: projects.length, data: projects });
  } catch (err) { next(err); }
};

exports.getProject = async (req, res, next) => {
  try {
    const project = await projectService.getProject(req.params.id, req.user);
    res.json({ success: true, data: project });
  } catch (err) { next(err); }
};

exports.updateProject = async (req, res, next) => {
  try {
    const project = await projectService.updateProject(req.params.id, req.body, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'project_updated', targetId: String(project._id), targetName: project.name, projectId: project._id });
    res.json({ success: true, message: 'Project updated.', data: project });

    const io = req.app.get('io');
    if (io) io.to(`project:${project._id}`).emit('project_updated', { project });

  } catch (err) { next(err); }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const result = await projectService.deleteProject(req.params.id, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'project_deleted', targetId: req.params.id, targetName: 'Project' });
    res.json({ success: true, ...result });

    const io = req.app.get('io');
    if (io) io.emit('project_deleted', { id: req.params.id });

  } catch (err) { next(err); }
};

exports.addMember = async (req, res, next) => {
  try {
    const project = await projectService.addMember(req.params.id, req.body.userId, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'member_added', targetId: req.body.userId, targetName: 'Member', projectId: project._id });
    res.json({ success: true, message: 'Member added.', data: project });

    const io = req.app.get('io'); // <--- Fixed here
    if (io) io.to(`project:${project._id}`).emit('member_added', { projectId: project._id, userId: req.body.userId });

  } catch (err) { next(err); }
};

exports.removeMember = async (req, res, next) => {
  try {
    const project = await projectService.removeMember(req.params.id, req.params.userId, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'member_deleted', targetId: req.params.userId, targetName: 'Member', projectId: project._id });
    res.json({ success: true, message: 'Member removed.', data: project });

    const io = req.app.get('io'); // <--- Fixed here
    if (io) io.to(`project:${project._id}`).emit('member_removed', { projectId: project._id, userId: req.params.userId });

  } catch (err) { next(err); }
};

exports.getProjectFiles = async (req, res, next) => {
  try {
    const files = await projectService.getProjectFiles(req.params.id, req.user);
    res.json({ success: true, data: files });
  } catch (err) { next(err); }
};

exports.uploadFile = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const fileData = {
      name: req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      type: req.file.mimetype,
      size: `${(req.file.size / 1024).toFixed(1)} KB`,
    };
    const file = await projectService.uploadFile(req.params.id, fileData, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'file_uploaded', targetId: String(file._id), targetName: file.name, projectId: req.params.id });
    res.status(201).json({ success: true, message: 'File uploaded.', data: file });
  } catch (err) { next(err); }
};

exports.deleteFile = async (req, res, next) => {
  try {
    const result = await projectService.deleteFile(req.params.id, req.params.fileId, req.user);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

exports.getProjectChat = async (req, res, next) => {
  try {
    const chats = await projectService.getProjectChat(req.params.id, req.user);
    res.json({ success: true, data: chats });
  } catch (err) { next(err); }
};

exports.sendChatMessage = async (req, res, next) => {
  try {
    const message = await projectService.sendChatMessage(req.params.id, req.body.text, req.user);
    
    // Socket.io emission
    const io = req.app.get('io');
    if (io) io.to(`project:${req.params.id}`).emit('new_chat_message', { projectId: req.params.id, message });
    
    res.status(201).json({ success: true, data: message });
  } catch (err) { next(err); }
};

exports.getProjectActivity = async (req, res, next) => {
  try {
    const activities = await projectService.getProjectActivity(req.params.id, req.user);
    res.json({ success: true, data: activities });
  } catch (err) { next(err); }
};
