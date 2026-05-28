/**
 * Cleanup script: Remove duplicate transactions from DB
 * Keeps the first entry, removes later duplicates based on:
 * - Same userId + date + amount + type + reference (if reference exists)
 * - Same userId + date + amount + type + merchant (case-insensitive, if no reference)
 */
const mongoose = require('mongoose');
require('dotenv').config();

async function cleanup() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');

  const Transaction = mongoose.connection.db.collection('transactions');
  
  // Find duplicates by reference (most accurate)
  const refDuplicates = await Transaction.aggregate([
    { $match: { reference: { $ne: null, $ne: '' } } },
    { $group: {
      _id: { userId: '$userId', reference: '$reference', amount: '$amount', type: '$type' },
      count: { $sum: 1 },
      ids: { $push: '$_id' },
      firstId: { $first: '$_id' },
    }},
    { $match: { count: { $gt: 1 } } },
  ]).toArray();

  let removedCount = 0;

  for (const dup of refDuplicates) {
    // Keep first, remove rest
    const idsToRemove = dup.ids.filter(id => id.toString() !== dup.firstId.toString());
    await Transaction.deleteMany({ _id: { $in: idsToRemove } });
    removedCount += idsToRemove.length;
  }

  // Find duplicates by merchant (case-insensitive) for entries without reference
  const merchantDuplicates = await Transaction.aggregate([
    { $match: { $or: [{ reference: null }, { reference: '' }] } },
    { $addFields: { merchantLower: { $toLower: '$merchant' } } },
    { $group: {
      _id: { userId: '$userId', date: '$date', amount: '$amount', type: '$type', merchant: '$merchantLower' },
      count: { $sum: 1 },
      ids: { $push: '$_id' },
      firstId: { $first: '$_id' },
    }},
    { $match: { count: { $gt: 1 } } },
  ]).toArray();

  for (const dup of merchantDuplicates) {
    const idsToRemove = dup.ids.filter(id => id.toString() !== dup.firstId.toString());
    await Transaction.deleteMany({ _id: { $in: idsToRemove } });
    removedCount += idsToRemove.length;
  }

  console.log(`Removed ${removedCount} duplicate transactions`);
  await mongoose.disconnect();
}

cleanup().catch(console.error);
