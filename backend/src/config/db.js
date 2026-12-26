const dns = require('node:dns');
const mongoose = require('mongoose');
const env = require('./env');

let isConnected = false;

function ensureSrvDnsResolver() {
  if (!env.mongoUri.startsWith('mongodb+srv://')) return;
  const current = dns.getServers();
  // On some Windows setups Node's c-ares resolver defaults to loopback (127.0.0.1),
  // which causes `querySrv ECONNREFUSED` for MongoDB Atlas SRV URIs.
  if (current.length === 0 || current.every((s) => s === '127.0.0.1' || s === '::1')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    console.log('[DB] Configured fallback DNS servers (8.8.8.8, 1.1.1.1) for MongoDB Atlas SRV lookup.');
  }
}

async function connectDB() {
  if (!env.mongoUri || env.mongoUri.includes('<username>')) {
    console.warn(
      '[DB] MONGODB_URI is not configured with real Atlas credentials in backend/.env. Server started in degraded mode (DB routes will return 503).'
    );
    return false;
  }

  ensureSrvDnsResolver();
  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    isConnected = true;
    console.log('[DB] MongoDB connected successfully.');
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('[DB] MongoDB disconnected.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[DB] MongoDB error:', err.message);
  });

  await mongoose.connect(env.mongoUri, {
    autoIndex: env.nodeEnv !== 'production',
    serverSelectionTimeoutMS: 10000,
    family: 4,
    maxPoolSize: 10,
    minPoolSize: 1,
  });

  isConnected = true;
  return true;
}

function getDbStatus() {
  return mongoose.connection.readyState === 1 && isConnected ? 'connected' : 'disconnected';
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
  }
}

module.exports = { connectDB, getDbStatus, disconnectDB };
