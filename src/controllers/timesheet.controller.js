const timesheetService = require('../services/timesheet.service');
const activityService = require('../services/activity.service');

exports.createEntry = async (req, res, next) => {
  try {
    const entry = await timesheetService.createEntry(req.body, req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'timesheet_submitted', targetId: String(entry._id), targetName: `${entry.hours}h`, projectId: entry.projectId });
    res.status(201).json({ success: true, message: 'Time logged.', data: entry });
  } catch (err) { next(err); }
};

exports.getEntries = async (req, res, next) => {
  try {
    const entries = await timesheetService.getEntries(req.user, req.query);
    res.json({ success: true, count: entries.length, data: entries });
  } catch (err) { next(err); }
};

exports.getEntry = async (req, res, next) => {
  try {
    const entry = await timesheetService.getEntry(req.params.id, req.user);
    res.json({ success: true, data: entry });
  } catch (err) { next(err); }
};

exports.updateEntry = async (req, res, next) => {
  try {
    const entry = await timesheetService.updateEntry(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Entry updated.', data: entry });
  } catch (err) { next(err); }
};

exports.deleteEntry = async (req, res, next) => {
  try {
    const result = await timesheetService.deleteEntry(req.params.id, req.user);
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
};

exports.approveEntry = async (req, res, next) => {
  try {
    const entry = await timesheetService.approveEntry(req.params.id, 'approved', req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'timesheet_approved', targetId: String(entry._id), targetName: `${entry.hours}h`, projectId: entry.projectId });
    res.json({ success: true, message: 'Entry approved.', data: entry });
  } catch (err) { next(err); }
};

exports.rejectEntry = async (req, res, next) => {
  try {
    const entry = await timesheetService.approveEntry(req.params.id, 'rejected', req.user);
    await activityService.createActivity({ userId: req.user._id, type: 'timesheet_rejected', targetId: String(entry._id), targetName: `${entry.hours}h`, projectId: entry.projectId });
    res.json({ success: true, message: 'Entry rejected.', data: entry });
  } catch (err) { next(err); }
};
