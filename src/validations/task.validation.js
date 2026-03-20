const Joi = require('joi');

const subtask = Joi.object({
  title: Joi.string().trim().min(1).required(),
  completed: Joi.boolean().default(false),
});

const createTask = Joi.object({
  title: Joi.string().trim().min(1).max(200).required(),
  description: Joi.string().allow('').optional(),
  status: Joi.string().valid('todo', 'in-progress', 'review', 'done').default('todo'),
  priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
  dueDate: Joi.date().iso().allow(null).optional(),
  assigneeId: Joi.string().allow('', null).optional(),
  assigneeIds: Joi.array().items(Joi.string()).default([]),
  subtasks: Joi.array().items(subtask).default([]),
  labels: Joi.array().items(Joi.string()).default([]),
});

const updateTask = Joi.object({
  title: Joi.string().trim().min(1).max(200),
  description: Joi.string().allow(''),
  status: Joi.string().valid('todo', 'in-progress', 'review', 'done'),
  priority: Joi.string().valid('low', 'medium', 'high'),
  dueDate: Joi.date().iso().allow(null),
  assigneeId: Joi.string().allow('', null),
  assigneeIds: Joi.array().items(Joi.string()),
  subtasks: Joi.array().items(subtask),
  labels: Joi.array().items(Joi.string()),
}).min(1);

const updateTaskStatus = Joi.object({
  status: Joi.string().valid('todo', 'in-progress', 'review', 'done').required(),
});

const addComment = Joi.object({
  text: Joi.string().trim().min(1).max(5000).required(),
});

module.exports = { createTask, updateTask, updateTaskStatus, addComment };
