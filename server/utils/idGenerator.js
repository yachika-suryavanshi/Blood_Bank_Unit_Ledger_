const crypto = require('crypto');

function generateId(prefix) {
  const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${Date.now()}-${randomSuffix}`;
}

module.exports = { generateId };
