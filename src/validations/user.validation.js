const Joi = require('joi');

const createUser = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).default('ProFlow@123'),
  role: Joi.string().valid('Super Admin', 'Admin', 'Employee', 'Manager', 'Developer', 'Designer').required(),
  organizationId: Joi.string().allow('', null).optional(),
  department: Joi.string().allow('').optional(),
  timezone: Joi.string().optional(),
});

const updateUser = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  email: Joi.string().email(),
  role: Joi.string().valid('Super Admin', 'Admin', 'Employee', 'Manager', 'Developer', 'Designer'),
  department: Joi.string().allow(''),
  workload: Joi.number().min(0).max(100),
  status: Joi.string().valid('online', 'offline', 'busy'),
  timezone: Joi.string(),
  organizationId: Joi.string().allow('', null),
}).min(1);

const updateProfile = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  department: Joi.string().allow(''),
  timezone: Joi.string(),
  currentPassword: Joi.string().min(6),
  newPassword: Joi.string().min(6),
}).min(1);

module.exports = { createUser, updateUser, updateProfile };
