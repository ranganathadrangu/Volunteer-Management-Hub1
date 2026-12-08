require('dotenv').config();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const mongoose = require('mongoose');
const connectDB = require('./db');
const { seedDatabase } = require('./seed');
const { requireAuth } = require('./middleware/auth');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

app.use('/api/auth', require('./routes/auth'));

app.use('/api', requireAuth);

app.use('/api/stats', require('./routes/stats'));
app.use('/api/opportunities', require('./routes/opportunities'));
app.use('/api/volunteers', require('./routes/volunteers'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/reports', require('./routes/reports'));

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((item) => item.message);
    return res.status(400).json({ message: messages.join('. ') });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid record identifier' });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: 'A volunteer with this email already exists' });
  }
  if (error.message && error.message.includes('buffering timed out')) {
    return res.status(503).json({ message: 'Database connection is unavailable' });
  }

  console.error(error);
  return res.status(error.status || 500).json({
    message: error.status ? error.message : 'Something went wrong on the server',
  });
});

async function ensureAdmin() {
  const email = String(process.env.ADMIN_EMAIL || 'admin@kinetikcode.org').toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || 'Admin@12345');
  const existing = await User.findOne({ email });
  if (existing) return;

  await User.create({
    name: process.env.ADMIN_NAME || 'Alex Morgan',
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'admin',
  });
  console.log(`Admin account ready: ${email}`);
}

async function start() {
  try {
    await connectDB();
    await ensureAdmin();
    if (process.env.SEED_ON_START === 'true') {
      await seedDatabase();
    }
    app.listen(PORT, () => {
      console.log(`Kinetik Code API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Unable to start server:', error.message);
    process.exit(1);
  }
}

start();
