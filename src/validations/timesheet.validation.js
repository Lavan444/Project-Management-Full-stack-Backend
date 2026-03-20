const Joi = require('joi');

const createEntry = Joi.object({
  projectId: Joi.string().required(),
  taskId: Joi.string().allow('', null).optional(),
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
    'string.pattern.base': 'Date must be in YYYY-MM-DD format',
  }),
  hours: Joi.number().min(0.5).max(24).required(),
  description: Joi.string().allow('').optional(),
});

const updateEntry = Joi.object({
  projectId: Joi.string(),
  taskId: Joi.string().allow('', null),
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
  hours: Joi.number().min(0.5).max(24),
  description: Joi.string().allow(''),
}).min(1);

module.exports = { createEntry, updateEntry };
