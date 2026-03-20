const mongoose = require('mongoose');

const timesheetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
    index: true,
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project is required'],
    index: true,
  },
  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    default: null,
  },
  date: {
    type: String, // 'YYYY-MM-DD'
    required: [true, 'Date is required'],
  },
  hours: {
    type: Number,
    required: [true, 'Hours logged is required'],
    min: [0.5, 'Minimum 0.5 hours'],
    max: [24, 'Cannot exceed 24 hours'],
  },
  description: { type: String, trim: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
}, { timestamps: true });

module.exports = mongoose.model('TimesheetEntry', timesheetSchema);
