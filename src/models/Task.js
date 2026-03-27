const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true },
}, { timestamps: true });

const attachmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true },
  type: { type: String },
  size: { type: String },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const subtaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  completed: { type: Boolean, default: false },
});

const taskSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project is required'],
    index: true,
  },
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: { type: String, trim: true, default: '' },
  status: {
    type: String,
    enum: ['todo', 'in-progress', 'review', 'done'],
    default: 'todo',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  dueDate: { type: Date },
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  assigneeIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  subtasks: [subtaskSchema],
  comments: [commentSchema],
  attachments: [attachmentSchema],
  labels: [{ type: String }],
}, { timestamps: true });

// Auto-recalculate project progress when status changes
taskSchema.post('save', async function () {
  await recalcProgress(this.projectId);
});
taskSchema.post('findOneAndUpdate', async function (doc) {
  if (doc) await recalcProgress(doc.projectId);
});
taskSchema.post('findOneAndDelete', async function (doc) {
  if (doc) await recalcProgress(doc.projectId);
});

async function recalcProgress(projectId) {
  if (!projectId) return;
  try {
    const Task = mongoose.model('Task');
    const Project = mongoose.model('Project');
    const tasks = await Task.find({ projectId });
    if (tasks.length === 0) {
      await Project.findByIdAndUpdate(projectId, { progress: 0 });
      return;
    }
    const done = tasks.filter(t => t.status === 'done').length;
    const progress = Math.round((done / tasks.length) * 100);
    await Project.findByIdAndUpdate(projectId, { progress });
  } catch (e) {
    // Non-critical
  }
}

module.exports = mongoose.model('Task', taskSchema);
