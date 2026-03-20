const logger = require('../config/logger');

/**
 * Socket.io server setup.
 * Handles real-time events:
 * - join_project / leave_project (room management)
 * - task_status_updated (Kanban drag-and-drop broadcast)
 * - new_chat_message (Project chat)
 * - user_online / user_offline (presence)
 */
const setupSockets = (io) => {
  // Middleware: verify JWT on socket connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) return next(new Error('Authentication required'));

      const jwt = require('jsonwebtoken');
      const { JWT_SECRET } = require('../config/env');
      const User = require('../models/User');

      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.user.name} (${socket.id})`);

    // Mark user online
    const User = require('../models/User');
    User.findByIdAndUpdate(socket.user._id, { status: 'online' }).catch(() => {});

    // Join project room for real-time updates
    socket.on('join_project', (projectId) => {
      socket.join(`project:${projectId}`);
      logger.debug(`${socket.user.name} joined project room: ${projectId}`);
    });

    // Leave project room
    socket.on('leave_project', (projectId) => {
      socket.leave(`project:${projectId}`);
    });

    // Client-side task status update (alternative to REST for instant feel)
    socket.on('task_status_update', ({ taskId, status, projectId }) => {
      // Broadcast to all in project room
      socket.to(`project:${projectId}`).emit('task_status_updated', { taskId, status, projectId });
    });

    // Client sends a chat message via socket
    socket.on('send_chat_message', async ({ projectId, text }) => {
      try {
        const projectService = require('../services/project.service');
        const message = await projectService.sendChatMessage(projectId, text, socket.user);
        io.to(`project:${projectId}`).emit('new_chat_message', { projectId, message });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.user?.name} (${socket.id})`);
      User.findByIdAndUpdate(socket.user._id, { status: 'offline' }).catch(() => {});
    });
  });
};

module.exports = setupSockets;
