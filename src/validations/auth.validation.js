const Joi = require('joi');

const register = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(6).max(100).required(),
  role: Joi.string().valid('Super Admin', 'Admin', 'Employee', 'Manager', 'Developer', 'Designer').default('Employee'),
  organizationId: Joi.string().allow('', null).optional(),
  department: Joi.string().allow('', null).optional(),
});

const login = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});

const forgotPassword = Joi.object({
  email: Joi.string().email().lowercase().required(),
});

const resetPassword = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(6).max(100).required(),
});

module.exports = { register, login, forgotPassword, resetPassword };
