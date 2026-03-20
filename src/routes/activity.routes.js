const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/activity.controller');
const { protect } = require('../middlewares/auth');

router.use(protect);

router.get('/', ctrl.getActivities);
router.get('/project/:projectId', ctrl.getProjectActivities);

module.exports = router;
