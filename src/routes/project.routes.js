const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/project.controller');
const { protect } = require('../middlewares/auth');
const { isAdminOrAbove } = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const upload = require('../middlewares/upload');
const schema = require('../validations/project.validation');

router.use(protect);

// CRUD
router.route('/')
  .get(ctrl.getProjects)          // GET /api/projects
  .post(validate(schema.createProject), ctrl.createProject); // POST /api/projects

router.route('/:id')
  .get(ctrl.getProject)           // GET /api/projects/:id
  .put(validate(schema.updateProject), ctrl.updateProject)   // PUT /api/projects/:id
  .delete(isAdminOrAbove, ctrl.deleteProject); // DELETE /api/projects/:id

// Members
router.post('/:id/members', isAdminOrAbove, validate(schema.addMember), ctrl.addMember);
router.delete('/:id/members/:userId', isAdminOrAbove, ctrl.removeMember);

// Files
router.route('/:id/files')
  .get(ctrl.getProjectFiles)
  .post(isAdminOrAbove, upload.single('file'), ctrl.uploadFile);
router.delete('/:id/files/:fileId', isAdminOrAbove, ctrl.deleteFile);

// Chat
router.route('/:id/chat')
  .get(ctrl.getProjectChat)
  .post(validate(schema.addChat), ctrl.sendChatMessage);

// Activity
router.get('/:id/activity', ctrl.getProjectActivity);

module.exports = router;
