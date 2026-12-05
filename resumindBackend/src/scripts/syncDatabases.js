const mongoose = require('mongoose');
const {
  getDualDbDiagnostics,
  syncMongoToFirebase,
  syncFirebaseToMongo,
  syncBothDirections
} = require('../services/dbSyncService');

function parseDirection() {
  const args = process.argv.slice(2);
  if (args.includes('--status')) return 'status';
  const dirArg = args.find((a) => a.startsWith('--direction='));
  if (dirArg) return dirArg.split('=')[1].trim();
  return 'mongo-to-firebase';
}

async function main() {
  const mode = parseDirection();
  console.log(`\n=== Resumind AI Dual-DB Manager (${mode}) ===\n`);

  try {
    if (mode === 'status') {
      const diag = await getDualDbDiagnostics();
      console.log('MongoDB :', diag.status.mongo);
      console.log('Firebase:', diag.status.firebase);
      console.log('\nCollection Counts:');
      console.table(diag.collections);
    } else if (mode === 'mongo-to-firebase') {
      const res = await syncMongoToFirebase();
      console.log(`Synced ${res.syncedTotal} documents from MongoDB Atlas -> Firebase Firestore.`);
      console.table(res.collections);
    } else if (mode === 'firebase-to-mongo') {
      const res = await syncFirebaseToMongo();
      console.log(`Synced ${res.syncedTotal} documents from Firebase Firestore -> MongoDB Atlas.`);
      console.table(res.collections);
    } else if (mode === 'both') {
      const res = await syncBothDirections();
      console.log(
        `Bidirectional sync complete: pushed ${res.pushedToFirebase} to Firebase, ${res.pushedToMongo} to MongoDB.`
      );
      console.table(res.collections);
    } else {
      console.error(`Unknown mode "${mode}". Use --status, --direction=mongo-to-firebase, --direction=firebase-to-mongo, or --direction=both.`);
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('\n[SYNC ERROR]', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

main();
