const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

async function seedAdmin() {
  if (!env.adminSeed.email || !env.adminSeed.password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before running seed:admin.');
    process.exit(1);
  }
  await connectDB();
  const existing = await User.findOne({ email: env.adminSeed.email.toLowerCase() });
  if (existing) {
    console.log(`Admin already exists: ${existing.email} (role: ${existing.role})`);
  } else {
    const passwordHash = await bcrypt.hash(env.adminSeed.password, env.bcryptSaltRounds);
    await User.create({
      name: env.adminSeed.name,
      email: env.adminSeed.email.toLowerCase(),
      passwordHash,
      role: 'admin',
      isActive: true,
      approvalStatus: 'approved',
    });
    console.log(`Seeded admin account: ${env.adminSeed.email}`);
  }
  await disconnectDB();
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err.message);
  process.exit(1);
});
