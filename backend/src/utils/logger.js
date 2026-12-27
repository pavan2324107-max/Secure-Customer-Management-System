const fs = require('node:fs');
const path = require('node:path');
const env = require('../config/env');

fs.mkdirSync(env.logsDir, { recursive: true });

const SENSITIVE_KEYS = /password|token|authorization|cookie|secret|smtp|brevo|api[-_]?key/i;

function redact(value) {
  if (!value || typeof value !== 'object') return value;
  const copy = Array.isArray(value) ? [] : {};
  for (const [k, v] of Object.entries(value)) {
    copy[k] = SENSITIVE_KEYS.test(k) ? '[REDACTED]' : typeof v === 'object' ? redact(v) : v;
  }
  return copy;
}

function appendLog(filename, line) {
  const filePath = path.join(env.logsDir, filename);
  const entry = `[${new Date().toISOString()}] ${line}\n`;
  // Non-blocking async file append (BDF Module 6)
  fs.promises.appendFile(filePath, entry, 'utf8').catch(() => {
    // Avoid crashing server if log write fails
  });
}

module.exports = {
  logAccess: (message) => appendLog('access.log', message),
  logError: (message, meta) => {
    const safeMeta = meta ? ` ${JSON.stringify(redact(meta))}` : '';
    appendLog('error.log', `${message}${safeMeta}`);
  },
  redact,
};
