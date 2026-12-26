const { logAccess } = require('../utils/logger');

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    // Never log request bodies, cookies, tokens, or auth headers
    const line = `${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${duration}ms ip=${req.ip}`;
    logAccess(line);
  });
  next();
}

module.exports = requestLogger;
