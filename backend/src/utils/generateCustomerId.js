const Counter = require('../models/Counter');

// Atomically generates sequential unique IDs like CUST-00001
async function generateCustomerCode() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'customerCode' },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true }
  );
  return `CUST-${String(counter.seq).padStart(5, '0')}`;
}

module.exports = generateCustomerCode;
