/**
 * Seed script — creates default test accounts in the database.
 * Run once with: node scripts/seed.js
 *
 * Demo accounts created:
 *   superadmin@proflow.com  / ProFlow@123  (Super Admin)
 *   admin@proflow.com       / ProFlow@123  (Admin)
 *   employee@proflow.com    / ProFlow@123  (Employee)
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const logger = require('../src/config/logger');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  logger.info('Connected to MongoDB');

  // Create a default organization
  let org = await Organization.findOne({ name: 'ProFlow Demo Inc.' });
  if (!org) {
    org = await Organization.create({ name: 'ProFlow Demo Inc.', industry: 'Technology', size: '11-50', plan: 'Pro' });
    logger.info(`Created organization: ${org.name}`);
  }

  const accounts = [
    { name: 'Super Admin', email: 'superadmin@proflow.com', password: 'ProFlow@123', role: 'Super Admin' },
    { name: 'Organization Admin', email: 'admin@proflow.com', password: 'ProFlow@123', role: 'Admin', organizationId: org._id },
    { name: 'Demo Employee', email: 'employee@proflow.com', password: 'ProFlow@123', role: 'Employee', organizationId: org._id },
    { name: 'Alice Developer', email: 'alice@proflow.com', password: 'ProFlow@123', role: 'Developer', organizationId: org._id, department: 'Engineering' },
    { name: 'Bob Designer', email: 'bob@proflow.com', password: 'ProFlow@123', role: 'Designer', organizationId: org._id, department: 'Design' },
  ];

  for (const acc of accounts) {
    const exists = await User.findOne({ email: acc.email });
    if (!exists) {
      await User.create(acc);
      logger.info(`Created user: ${acc.email} [${acc.role}]`);
    } else {
      logger.info(`Skipped (already exists): ${acc.email}`);
    }
  }

  logger.info('\n✅ Seed complete!\n');
  logger.info('Demo accounts:');
  accounts.forEach(a => logger.info(`  ${a.role.padEnd(15)} → ${a.email} / ProFlow@123`));
  await mongoose.disconnect();
};

seed().catch(err => { console.error(err); process.exit(1); });
