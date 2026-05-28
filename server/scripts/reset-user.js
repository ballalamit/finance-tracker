const mongoose = require('mongoose');
require('dotenv').config();

const userId = '6a18016d0f342e5174bfb893';

async function resetUser() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  const results = await Promise.all([
    db.collection('transactions').deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
    db.collection('uploads').deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
    db.collection('categories').deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
    db.collection('accounts').deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
    db.collection('budgets').deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
    db.collection('chatsessions').deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
    db.collection('accountpasswords').deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
  ]);

  console.log('Deleted:');
  console.log('  Transactions:', results[0].deletedCount);
  console.log('  Uploads:', results[1].deletedCount);
  console.log('  Categories:', results[2].deletedCount);
  console.log('  Accounts:', results[3].deletedCount);
  console.log('  Budgets:', results[4].deletedCount);
  console.log('  Chat Sessions:', results[5].deletedCount);
  console.log('  Passwords:', results[6].deletedCount);
  console.log('\nUser kept. Re-login to re-seed defaults.');
  await mongoose.disconnect();
}

resetUser().catch(console.error);
