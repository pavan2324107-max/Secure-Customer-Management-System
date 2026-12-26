// Strips NoSQL operator keys ($, .) and prototype-pollution keys from req.body / req.query / req.params
function cleanObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(cleanObject);
  }
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (
      key.startsWith('$') ||
      key.includes('.') ||
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype'
    ) {
      continue;
    }
    clean[key] = cleanObject(value);
  }
  return clean;
}

function sanitizeInput(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = cleanObject(req.body);
  if (req.query && typeof req.query === 'object') req.query = cleanObject(req.query);
  if (req.params && typeof req.params === 'object') req.params = cleanObject(req.params);
  next();
}

module.exports = sanitizeInput;
