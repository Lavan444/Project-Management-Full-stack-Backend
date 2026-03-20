const TimesheetEntry = require('../models/TimesheetEntry');
const Project = require('../models/Project');

const getFilter = (user) => {
  if (user.role === 'Super Admin') return {};
  if (user.role === 'Admin') {
    return {}; // Admin sees all entries; we'll filter by org project IDs below
  }
  return { userId: user._id };
};

const createEntry = async (data, user) => {
  // Verify project access
  const projectFilter = user.role === 'Employee'
    ? { _id: data.projectId, members: user._id }
    : { _id: data.projectId };
  const project = await Project.findOne(projectFilter);
  if (!project) {
    const err = new Error('Project not found or access denied.'); err.statusCode = 404; throw err;
  }
  return TimesheetEntry.create({ ...data, userId: user._id });
};

const getEntries = async (user, query = {}) => {
  const filter = { ...getFilter(user) };
  if (query.projectId) filter.projectId = query.projectId;
  if (query.status) filter.status = query.status;
  if (query.dateFrom || query.dateTo) {
    filter.date = {};
    if (query.dateFrom) filter.date.$gte = query.dateFrom;
    if (query.dateTo) filter.date.$lte = query.dateTo;
  }

  // For Admin: restrict to their org's projects
  if (user.role === 'Admin') {
    const orgProjects = await Project.find({ organizationId: user.organizationId }).select('_id');
    filter.projectId = { $in: orgProjects.map(p => p._id) };
    if (query.projectId) filter.projectId = query.projectId; // override with specific
  }

  return TimesheetEntry.find(filter)
    .populate('userId', 'name avatar email')
    .populate('projectId', 'name')
    .populate('taskId', 'title')
    .sort({ date: -1, createdAt: -1 });
};

const getEntry = async (entryId, user) => {
  const entry = await TimesheetEntry.findById(entryId)
    .populate('userId', 'name avatar')
    .populate('projectId', 'name')
    .populate('taskId', 'title');
  if (!entry) { const err = new Error('Entry not found.'); err.statusCode = 404; throw err; }
  if (user.role === 'Employee' && String(entry.userId._id) !== String(user._id)) {
    const err = new Error('Access denied.'); err.statusCode = 403; throw err;
  }
  return entry;
};

const updateEntry = async (entryId, data, user) => {
  const entry = await getEntry(entryId, user);
  if (String(entry.userId._id || entry.userId) !== String(user._id) && user.role !== 'Super Admin' && user.role !== 'Admin') {
    const err = new Error('You can only update your own entries.'); err.statusCode = 403; throw err;
  }
  if (entry.status !== 'pending') {
    const err = new Error('Cannot edit an approved or rejected entry.'); err.statusCode = 400; throw err;
  }
  Object.assign(entry, data);
  return entry.save();
};

const deleteEntry = async (entryId, user) => {
  const entry = await getEntry(entryId, user);
  await entry.deleteOne();
  return { message: 'Timesheet entry deleted.' };
};

const approveEntry = async (entryId, status, user) => {
  if (user.role !== 'Super Admin' && user.role !== 'Admin') {
    const err = new Error('Only admins can approve/reject entries.'); err.statusCode = 403; throw err;
  }
  const entry = await TimesheetEntry.findByIdAndUpdate(entryId, { status }, { new: true });
  if (!entry) { const err = new Error('Entry not found.'); err.statusCode = 404; throw err; }
  return entry;
};

module.exports = { createEntry, getEntries, getEntry, updateEntry, deleteEntry, approveEntry };
