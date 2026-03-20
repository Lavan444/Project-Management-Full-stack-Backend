const Joi = require('joi');

const createProject = Joi.object({
  name: Joi.string().trim().min(2).max(150).required(),
  description: Joi.string().allow('').optional(),
  status: Joi.string().valid('Active', 'Completed', 'On Hold', 'At Risk').default('Active'),
  health: Joi.string().valid('Healthy', 'At Risk', 'Critical').default('Healthy'),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
  members: Joi.array().items(Joi.string()).default([]),
  organizationId: Joi.string().allow('', null).optional(),
});

const updateProject = Joi.object({
  name: Joi.string().trim().min(2).max(150),
  description: Joi.string().allow(''),
  status: Joi.string().valid('Active', 'Completed', 'On Hold', 'At Risk'),
  health: Joi.string().valid('Healthy', 'At Risk', 'Critical'),
  startDate: Joi.date().iso(),
  endDate: Joi.date().iso(),
  members: Joi.array().items(Joi.string()),
}).min(1);

const addMember = Joi.object({
  userId: Joi.string().required(),
});

const addChat = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required(),
});

module.exports = { createProject, updateProject, addMember, addChat };
