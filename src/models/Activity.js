const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: [
      'task_created', 'task_completed', 'task_updated', 'task_deleted',
      'comment_added', 'file_uploaded',
      'project_created', 'project_updated', 'project_deleted',
      'member_added', 'member_updated', 'member_deleted',
      'timesheet_submitted', 'timesheet_approved', 'timesheet_rejected',
    ],
    required: true,
  },
  targetId: { type: String, required: true }, // Task ID, Project ID, User ID, etc.
  targetName: { type: String, required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
}, { timestamps: true });

activitySchema.index({ userId: 1 });
activitySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
