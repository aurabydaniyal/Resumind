const { initializeApp, getApps, getApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { config } = require('./env');

// Global singleton cache across warm Vercel serverless invocations
let cached = global.__resumindFirebase;
if (!cached) {
  cached = global.__resumindFirebase = {
    app: null,
    db: null,
    error: null,
    initialized: false,
    settingsApplied: false
  };
}

function normalizePrivateKey(key) {
  if (!key || typeof key !== 'string') return '';
  return key.replace(/\\n/g, '\n').trim();
}

function parseServiceAccount() {
  let rawJson = (config.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (
    (rawJson.startsWith("'") && rawJson.endsWith("'")) ||
    (rawJson.startsWith('"') && rawJson.endsWith('"'))
  ) {
    rawJson = rawJson.slice(1, -1).trim();
  }
  if (rawJson) {
    let parsed = null;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      try {
        const decoded = Buffer.from(rawJson, 'base64').toString('utf8');
        parsed = JSON.parse(decoded);
      } catch (err) {
        cached.error = `Invalid FIREBASE_SERVICE_ACCOUNT_JSON format: ${err.message}`;
        return null;
      }
    }

    if (parsed && parsed.private_key) {
      parsed.private_key = normalizePrivateKey(parsed.private_key);
    }
    if (parsed && (parsed.project_id || parsed.projectId) && (parsed.client_email || parsed.clientEmail) && (parsed.private_key || parsed.privateKey)) {
      return {
        projectId: parsed.project_id || parsed.projectId,
        clientEmail: parsed.client_email || parsed.clientEmail,
        privateKey: parsed.private_key || parsed.privateKey
      };
    }
  }

  if (config.FIREBASE_PROJECT_ID && config.FIREBASE_CLIENT_EMAIL && config.FIREBASE_PRIVATE_KEY) {
    return {
      projectId: config.FIREBASE_PROJECT_ID.trim(),
      clientEmail: config.FIREBASE_CLIENT_EMAIL.trim(),
      privateKey: normalizePrivateKey(config.FIREBASE_PRIVATE_KEY)
    };
  }

  return null;
}

function isFirebaseConfigured() {
  return Boolean(parseServiceAccount());
}

function ensureFirestoreInstance() {
  if (cached.db) return cached.db;

  const serviceAccount = parseServiceAccount();
  if (!serviceAccount) {
    return null;
  }

  try {
    let app = cached.app;
    if (!app) {
      if (getApps().length > 0) {
        app = getApp();
      } else {
        app = initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.projectId
        });
      }
      cached.app = app;
    }

    const db = config.FIREBASE_DATABASE_ID
      ? getFirestore(app, config.FIREBASE_DATABASE_ID.trim())
      : getFirestore(app);

    if (!cached.settingsApplied) {
      try {
        db.settings({ ignoreUndefinedProperties: true });
      } catch {
        // Ignore if settings were already applied in warm runtime
      }
      cached.settingsApplied = true;
    }

    cached.db = db;
    cached.initialized = true;
    cached.error = null;
    return db;
  } catch (err) {
    cached.error = err.message;
    cached.initialized = false;
    return null;
  }
}

async function connectFirebase() {
  if (!isFirebaseConfigured()) {
    return {
      connected: false,
      message: cached.error || 'Firebase credentials not configured'
    };
  }

  const db = ensureFirestoreInstance();
  if (!db) {
    const err = new Error(cached.error || 'Failed to initialize Firebase Firestore');
    throw err;
  }

  return {
    connected: true,
    db,
    message: 'Firebase Cloud Firestore connected'
  };
}

function getFirestoreDb() {
  if (!isFirebaseConfigured()) return null;
  return ensureFirestoreInstance();
}

function getFirebaseStatus() {
  if (!isFirebaseConfigured()) return 'unconfigured';
  if (cached.db) return 'connected';
  if (cached.error) return 'error';
  const db = ensureFirestoreInstance();
  return db ? 'connected' : 'error';
}

function getFirebaseError() {
  return cached.error || null;
}

module.exports = {
  parseServiceAccount,
  isFirebaseConfigured,
  connectFirebase,
  getFirestoreDb,
  getFirebaseStatus,
  getFirebaseError
};
