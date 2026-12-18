const User = require('../models/User');
const { hashPassword } = require('../middleware/auth');

const DEFAULT_USERS = [
  { name: 'System Admin', email: 'admin@bloodledger.com', password: 'password123', role: 'Admin' },
  { name: 'Blood Bank Staff', email: 'staff@bloodledger.com', password: 'password123', role: 'Staff' },
  { name: 'Duty Doctor', email: 'doctor@bloodledger.com', password: 'password123', role: 'Doctor' },
  { name: 'Registered Donor', email: 'donor@bloodledger.com', password: 'password123', role: 'Donor' },
  { name: 'Patient Recipient', email: 'recipient@bloodledger.com', password: 'password123', role: 'Recipient' },
];

async function seedDefaultUsers() {
  for (const account of DEFAULT_USERS) {
    const existing = await User.findOne({ email: account.email });
    if (!existing) {
      await User.create({
        name: account.name,
        email: account.email,
        passwordHash: hashPassword(account.password),
        role: account.role,
      });
    }
  }
}

module.exports = { seedDefaultUsers, DEFAULT_USERS };
