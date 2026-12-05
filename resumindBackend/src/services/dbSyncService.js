const User = require('../models/User');
const Resume = require('../models/Resume');
const ResumeVersion = require('../models/ResumeVersion');
const CoverLetter = require('../models/CoverLetter');
const Analysis = require('../models/Analysis');
const Job = require('../models/Job');
const SavedJob = require('../models/SavedJob');
const CompanyJobBoard = require('../models/CompanyJobBoard');
const JobSearch = require('../models/JobSearch');
const Plan = require('../models/Plan');
const ProviderConfig = require('../models/ProviderConfig');
const UsageEvent = require('../models/UsageEvent');
const AuditEvent = require('../models/AuditEvent');
const {
  connectMongo,
  isMongoReady,
  getDualDatabaseStatus
} = require('../config/db');
const {
  connectFirebase,
  isFirebaseConfigured,
  getFirebaseStatus
} = require('../config/firebase');
const { config } = require('../config/env');
const { mirrorDocToFirebase, mirrorDocToMongo } = require('../db/createDualModel');

const ALL_DUAL_MODELS = [
  User,
  Resume,
  ResumeVersion,
  CoverLetter,
  Analysis,
  Job,
  SavedJob,
  CompanyJobBoard,
  JobSearch,
  Plan,
  ProviderConfig,
  UsageEvent,
  AuditEvent
];

async function runInChunks(items, chunkSize, fn) {
  let processed = 0;
  for (let i = 0; i < items.length; i += chunkSize) {
    const slice = items.slice(i, i + chunkSize);
    await Promise.all(slice.map(fn));
    processed += slice.length;
  }
  return processed;
}

async function ensureBothDatabasesReady() {
  if (!config.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured.');
  }
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase Cloud Firestore credentials are not configured.');
  }

  await connectMongo();
  await connectFirebase();

  if (!isMongoReady()) {
    throw new Error('MongoDB Atlas is not connected.');
  }
  if (getFirebaseStatus() !== 'connected') {
    throw new Error('Firebase Cloud Firestore is not connected.');
  }
}

async function getDualDbDiagnostics() {
  if (config.MONGODB_URI && !isMongoReady()) {
    await connectMongo().catch(() => {});
  }
  if (isFirebaseConfigured() && getFirebaseStatus() !== 'connected') {
    await connectFirebase().catch(() => {});
  }

  const status = getDualDatabaseStatus();
  const collections = await Promise.all(
    ALL_DUAL_MODELS.map(async (DualModel) => {
      let mongoCount = null;
      let firebaseCount = null;

      if (status.mongo.ready) {
        mongoCount = await DualModel.mongoModel.countDocuments().catch(() => null);
      }
      if (status.firebase.ready) {
        firebaseCount = await DualModel.firebaseModel.countDocuments().catch(() => null);
      }

      return {
        model: DualModel.modelName,
        collection: DualModel.collectionName,
        mongoCount,
        firebaseCount,
        inSync:
          mongoCount !== null && firebaseCount !== null ? mongoCount === firebaseCount : null
      };
    })
  );

  return {
    status,
    collections
  };
}

async function syncMongoToFirebase() {
  await ensureBothDatabasesReady();

  const summary = {};
  let syncedTotal = 0;

  for (const DualModel of ALL_DUAL_MODELS) {
    const docs = await DualModel.mongoModel.find().lean();
    const count = await runInChunks(docs, 20, async (doc) => {
      const plain = { ...doc, _id: String(doc._id) };
      await mirrorDocToFirebase(DualModel.firebaseModel, plain);
    });
    summary[DualModel.collectionName] = count;
    syncedTotal += count;
  }

  return {
    direction: 'mongo-to-firebase',
    syncedTotal,
    collections: summary
  };
}

async function syncFirebaseToMongo() {
  await ensureBothDatabasesReady();

  const summary = {};
  let syncedTotal = 0;

  for (const DualModel of ALL_DUAL_MODELS) {
    const docs = await DualModel.firebaseModel.listAll();
    const count = await runInChunks(docs, 20, async (doc) => {
      await mirrorDocToMongo(
        DualModel.mongoModel,
        doc,
        DualModel.objectIdFields,
        DualModel.dateFields
      );
    });
    summary[DualModel.collectionName] = count;
    syncedTotal += count;
  }

  return {
    direction: 'firebase-to-mongo',
    syncedTotal,
    collections: summary
  };
}

async function syncBothDirections() {
  await ensureBothDatabasesReady();

  const summary = {};
  let pushedToFirebase = 0;
  let pushedToMongo = 0;

  for (const DualModel of ALL_DUAL_MODELS) {
    const [mongoDocs, firebaseDocs] = await Promise.all([
      DualModel.mongoModel.find().lean(),
      DualModel.firebaseModel.listAll()
    ]);

    const mongoMap = new Map(mongoDocs.map((d) => [String(d._id), { ...d, _id: String(d._id) }]));
    const firebaseMap = new Map(firebaseDocs.map((d) => [String(d._id), d]));

    const toFirebase = [];
    const toMongo = [];

    for (const [id, mDoc] of mongoMap.entries()) {
      const fDoc = firebaseMap.get(id);
      if (!fDoc) {
        toFirebase.push(mDoc);
      } else {
        const mTime = new Date(mDoc.updatedAt || mDoc.createdAt || 0).getTime();
        const fTime = new Date(fDoc.updatedAt || fDoc.createdAt || 0).getTime();
        if (mTime > fTime) {
          toFirebase.push(mDoc);
        } else if (fTime > mTime) {
          toMongo.push(fDoc);
        }
      }
    }

    for (const [id, fDoc] of firebaseMap.entries()) {
      if (!mongoMap.has(id)) {
        toMongo.push(fDoc);
      }
    }

    await runInChunks(toFirebase, 20, (doc) =>
      mirrorDocToFirebase(DualModel.firebaseModel, doc)
    );
    await runInChunks(toMongo, 20, (doc) =>
      mirrorDocToMongo(
        DualModel.mongoModel,
        doc,
        DualModel.objectIdFields,
        DualModel.dateFields
      )
    );

    summary[DualModel.collectionName] = {
      mongoTotal: mongoDocs.length,
      firebaseTotal: firebaseDocs.length,
      pushedToFirebase: toFirebase.length,
      pushedToMongo: toMongo.length
    };
    pushedToFirebase += toFirebase.length;
    pushedToMongo += toMongo.length;
  }

  return {
    direction: 'both',
    pushedToFirebase,
    pushedToMongo,
    collections: summary
  };
}

module.exports = {
  ALL_DUAL_MODELS,
  getDualDbDiagnostics,
  syncMongoToFirebase,
  syncFirebaseToMongo,
  syncBothDirections
};
