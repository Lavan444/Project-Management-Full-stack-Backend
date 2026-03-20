const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
  },
  industry: {
    type: String,
    enum: ['Technology', 'Design', 'Marketing', 'Finance', 'Healthcare', 'Education', 'Other'],
    default: 'Technology',
  },
  size: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
    default: '1-10',
  },
  logo: { type: String },
  plan: {
    type: String,
    enum: ['Free', 'Pro', 'Enterprise'],
    default: 'Free',
  },
  billingDate: { type: Date },
  billingAmount: { type: Number, default: 0 },
  securityPolicies: {
    enforceTwoFactor: { type: Boolean, default: false },
    restrictProjectCreationToAdmins: { type: Boolean, default: true },
    allowExternalGuests: { type: Boolean, default: false },
    ipAccessRestriction: { type: Boolean, default: false },
  },
}, { timestamps: true });

module.exports = mongoose.model('Organization', organizationSchema);
