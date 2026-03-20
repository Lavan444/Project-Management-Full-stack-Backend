const express = require('express');
const router = express.Router({ mergeParams: true });
const ctrl = require('../controllers/task.controller');
const { protect } = require('../middlewares/auth');
const { isAdminOrAbove } = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const upload = require('../middlewares/upload');
const schema = require('../validations/task.validation');

router.use(protect);

// Global tasks (GET /api/tasks — all tasks visible to user, used by Tasks.tsx page)
router.get('/', ctrl.getAllTasks);

// Project-scoped tasks: mounted at /api/projects/:projectId/tasks
const projectRouter = express.Router({ mergeParams: true });
projectRouter.use(protect);

projectRouter.route('/')
  .get(ctrl.getTasks)
  .post(isAdminOrAbove, validate(schema.createTask), ctrl.createTask);

projectRouter.route('/:taskId')
  .get(ctrl.getTask)
  .put(isAdminOrAbove, validate(schema.updateTask), ctrl.updateTask)
  .delete(isAdminOrAbove, ctrl.deleteTask);

// Status update (for drag-and-drop Kanban)
projectRouter.patch('/:taskId/status', validate(schema.updateTaskStatus), ctrl.updateTaskStatus);

// Comments
projectRouter.post('/:taskId/comments', validate(schema.addComment), ctrl.addComment);
projectRouter.delete('/:taskId/comments/:commentId', ctrl.deleteComment);

// Attachments
projectRouter.post('/:taskId/attachments', upload.single('file'), ctrl.addAttachment);
projectRouter.delete('/:taskId/attachments/:attachId', ctrl.deleteAttachment);

module.exports = { globalRouter: router, projectRouter };
