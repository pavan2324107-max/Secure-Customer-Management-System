const http = require('http');
const app = require('./src/app');
const env = require('./src/config/env');

const server = http.createServer(app);

server.listen(env.port, () => {
  console.log(`SCMS Backend running at http://localhost:${env.port} (${env.nodeEnv})`);
  console.log(`Health check: http://localhost:${env.port}/api/health`);
  if (!env.mongoUri) {
    console.log('Note: MONGODB_URI not set yet (Week 1 starter mode — DB connects in Week 2).');
  }
});

// Graceful shutdown
function shutdown(signal) {
  console.log(`\nReceived ${signal}. Closing HTTP server...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
