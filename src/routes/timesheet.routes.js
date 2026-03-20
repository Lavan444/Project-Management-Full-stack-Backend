const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/timesheet.controller');
const { protect } = require('../middlewares/auth');
const { isAdminOrAbove } = require('../middlewares/rbac');
const validate = require('../middlewares/validate');
const schema = require('../validations/timesheet.validation');

router.use(protect);

router.route('/')
  .get(ctrl.getEntries)
  .post(validate(schema.createEntry), ctrl.createEntry);

router.route('/:id')
  .get(ctrl.getEntry)
  .put(validate(schema.updateEntry), ctrl.updateEntry)
  .delete(ctrl.deleteEntry);

// Approval workflow
router.patch('/:id/approve', isAdminOrAbove, ctrl.approveEntry);
router.patch('/:id/reject', isAdminOrAbove, ctrl.rejectEntry);

module.exports = router;
