const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config({ path: __dirname + '/.env' });

const authRoutes = require('./routes/authRoutes');
const donorRoutes = require('./routes/donorRoutes');
const bloodUnitRoutes = require('./routes/bloodUnitRoutes');
const bloodRequestRoutes = require('./routes/bloodRequestRoutes');
const ledgerRoutes = require('./routes/ledgerRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { seedDefaultUsers } = require('./utils/seedUsers');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/', (req, res) => {
    res.send('Blood Bank Unit Ledger API is running');
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Backend is working!' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/donors', donorRoutes);
  app.use('/api/inventory', bloodUnitRoutes);
  app.use('/api/requests', bloodRequestRoutes);
  app.use('/api/ledger', ledgerRoutes);
  app.use('/api/reports', reportRoutes);

  return app;
}

if (require.main === module) {
  const app = createApp();

  mongoose
    .connect(process.env.MONGO_URI)
    .then(async () => {
      console.log('MongoDB connected successfully');
      await seedDefaultUsers();
      console.log('Default role accounts verified');
    })
    .catch((err) => console.error('MongoDB connection error:', err.message));

  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    console.error(`Server failed to start on port ${PORT}:`, err.message);
    process.exit(1);
  });
}

module.exports = { createApp };
