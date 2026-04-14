const mongoose = require('mongoose');

const projectFileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true },
  type: { type: String },
  size: { type: String },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const chatMessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true },
}, { timestamps: true });

const projectSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    default: null,
  },
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
    maxlength: [150, 'Project name cannot exceed 150 characters'],
  },
  description: { type: String, trim: true, default: '' },
  status: {
    type: String,
    enum: ['Active', 'Completed', 'On Hold', 'At Risk'],
    default: 'Active',
  },
  health: {
    type: String,
    enum: ['Healthy', 'At Risk', 'Critical'],
    default: 'Healthy',
  },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  startDate: { type: Date, required: [true, 'Start date is required'] },
  endDate: { type: Date, required: [true, 'End date is required'] },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  files: [projectFileSchema],
  chats: [chatMessageSchema],
}, { timestamps: true });

projectSchema.index({ organizationId: 1, name: 1 }, { unique: true });
projectSchema.index({ members: 1 });

module.exports = mongoose.model('Project', projectSchema);
