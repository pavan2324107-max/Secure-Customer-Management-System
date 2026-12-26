// Escapes regex metacharacters to prevent ReDoS / invalid regex errors
function escapeRegex(value = '') {
  return String(value).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = escapeRegex;
