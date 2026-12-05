const mongoose = require('mongoose');
const dns = require('dns');
const { config } = require('./env');
const {
  connectFirebase,
  isFirebaseConfigured,
  getFirebaseStatus,
  getFirebaseError
} = require('./firebase');
const { getDbRoute } = require('./dbContext');

// Set reliable public DNS servers for Atlas SRV lookups (prevents querySrv ECONNREFUSED on some networks)
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {
  // Ignore in environments where setting DNS servers is restricted
}

// Global cache for serverless environments (Vercel)
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null, lastError: null };
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

async function connectMongo() {
  if (!config.MONGODB_URI) {
    return {
      connected: false,
      message: 'MONGODB_URI not configured'
    };
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return {
      connected: true,
      message: 'Using existing database connection'
    };
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      dbName: config.MONGODB_DB_NAME,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000
    };

    cached.promise = mongoose.connect(config.MONGODB_URI, opts).then((m) => {
      cached.lastError = null;
      console.log('Successfully connected to MongoDB Atlas');
      return m;
    });
  }

  try {
    cached.conn = await cached.promise;
    return {
      connected: true,
      message: 'MongoDB Atlas connected'
    };
  } catch (error) {
    cached.promise = null;
    cached.lastError = error.message;
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
}

async function connectDB() {
  const route = getDbRoute();
  let mongoConnected = isMongoReady();
  let firebaseConnected = getFirebaseStatus() === 'connected';
  let mongoError = null;
  let firebaseError = null;

  const tasks = [];

  if (config.MONGODB_URI && !mongoConnected) {
    tasks.push(
      connectMongo()
        .then((res) => {
          mongoConnected = Boolean(res.connected);
        })
        .catch((err) => {
          mongoError = err;
        })
    );
  }

  if (isFirebaseConfigured() && !firebaseConnected) {
    tasks.push(
      connectFirebase()
        .then((res) => {
          firebaseConnected = Boolean(res.connected);
        })
        .catch((err) => {
          firebaseError = err;
        })
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }

  if (!mongoConnected && !firebaseConnected) {
    if (mongoError) throw mongoError;
    if (firebaseError) throw firebaseError;
    return {
      connected: false,
      mongoConnected: false,
      firebaseConnected: false,
      primary: route.primary,
      secondary: route.secondary,
      message: 'Neither MongoDB nor Firebase is connected or configured'
    };
  }

  return {
    connected: true,
    mongoConnected,
    firebaseConnected,
    primary: route.primary,
    secondary: route.secondary
  };
}

function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

function getDualDatabaseStatus() {
  const route = getDbRoute();
  return {
    platform: route.platform,
    primary: route.primary,
    secondary: route.secondary,
    mongo: {
      configured: Boolean(config.MONGODB_URI),
      status: getDatabaseStatus(),
      ready: isMongoReady(),
      error: cached.lastError || null
    },
    firebase: {
      configured: isFirebaseConfigured(),
      status: getFirebaseStatus(),
      ready: getFirebaseStatus() === 'connected',
      error: getFirebaseError()
    }
  };
}

module.exports = {
  connectDB,
  connectMongo,
  isMongoReady,
  getDatabaseStatus,
  getDualDatabaseStatus
};
