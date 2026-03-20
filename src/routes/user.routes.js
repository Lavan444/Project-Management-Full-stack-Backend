const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/user.controller');
const { protect } = require('../middlewares/auth');
const { isAdminOrAbove, isSelfOrAdmin } = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const upload = require('../middlewares/upload');
const schema = require('../validations/user.validation');

router.use(protect);

// Profile routes (must come before /:id)
router.patch('/me/profile', validate(schema.updateProfile), ctrl.updateProfile);
router.patch('/me/avatar', upload.single('avatar'), ctrl.updateAvatar);

// CRUD
router.route('/')
  .get(ctrl.getUsers)
  .post(isAdminOrAbove, validate(schema.createUser), ctrl.createUser);

router.route('/:id')
  .get(ctrl.getUser)
  .put(isSelfOrAdmin, validate(schema.updateUser), ctrl.updateUser)
  .delete(isAdminOrAbove, ctrl.deleteUser);

module.exports = router;
