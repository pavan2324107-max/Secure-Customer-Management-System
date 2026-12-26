const http = require('http');
const app = require('./src/app');
const env = require('./src/config/env');
const { connectDB, disconnectDB } = require('./src/config/db');

const server = http.createServer(app);

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error('[DB] Initial MongoDB connection failed:', err.message);
    console.warn('[DB] Server will continue running so /api/health reports status clearly.');
  }

  if (!env.isJwtSecretStrong()) {
    console.warn(
      '[SECURITY] JWT_SECRET is missing or weak in backend/.env. Set a 32+ char random secret before using Auth.'
    );
  }

  server.listen(env.port, '0.0.0.0', () => {
    console.log(`SCMS Backend running at http://0.0.0.0:${env.port} (${env.nodeEnv})`);
    console.log(`Health check: http://localhost:${env.port}/api/health`);
  });
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing server and database...`);
  await disconnectDB();
  server.close(() => {
    console.log('Server closed cleanly.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason?.message || reason);
});

start();
