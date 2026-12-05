const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { detectClientPlatform, runWithDbRoute } = require('../src/config/dbContext');
const { createDualModel } = require('../src/db/createDualModel');
const { matchesFilter, applyUpdate } = require('../src/models/firebase/FirebaseBaseModel');
const UserFirebaseModel = require('../src/models/firebase/UserFirebaseModel');

function createInMemoryStore(name, { isUser = false, failOnCalls = false } = {}) {
  const map = new Map();
  let calls = 0;
  let shouldFail = failOnCalls;

  const adapter = {
    collectionName: name,
    defaults: () => ({}),
    methods: isUser ? UserFirebaseModel.methods : {},
    getCalls: () => calls,
    setFail: (v) => {
      shouldFail = v;
    },
    getRawMap: () => map,
    _check() {
      calls++;
      if (shouldFail) throw new Error(`${name} database unavailable`);
    },
    findById(id) {
      return makeMockQuery(async () => {
        adapter._check();
        const found = map.get(String(id));
        return found ? { ...found } : null;
      });
    },
    findOne(filter = {}) {
      return makeMockQuery(async () => {
        adapter._check();
        for (const doc of map.values()) {
          if (matchesFilter(doc, filter)) return { ...doc };
        }
        return null;
      });
    },
    find(filter = {}) {
      return makeMockQuery(async () => {
        adapter._check();
        const out = [];
        for (const doc of map.values()) {
          if (matchesFilter(doc, filter)) out.push({ ...doc });
        }
        return out;
      });
    },
    async countDocuments(filter = {}) {
      adapter._check();
      let count = 0;
      for (const doc of map.values()) {
        if (matchesFilter(doc, filter)) count++;
      }
      return count;
    },
    async create(data) {
      adapter._check();
      const doc = { ...data, _id: String(data._id), createdAt: new Date(), updatedAt: new Date() };
      map.set(doc._id, doc);
      return { ...doc };
    },
    async upsertExactDoc(doc) {
      adapter._check();
      const copy = { ...doc, _id: String(doc._id) };
      map.set(copy._id, copy);
      return copy;
    },
    async findOneAndUpdate(filter, update, opts = {}) {
      adapter._check();
      for (const [id, doc] of map.entries()) {
        if (matchesFilter(doc, filter)) {
          const next = applyUpdate(doc, update);
          map.set(id, next);
          return { ...next };
        }
      }
      if (opts.upsert) {
        const created = applyUpdate({ _id: update.$setOnInsert?._id || 'upserted_id' }, update);
        map.set(String(created._id), created);
        return { ...created };
      }
      return null;
    },
    async updateOne(filter, update) {
      adapter._check();
      for (const [id, doc] of map.entries()) {
        if (matchesFilter(doc, filter)) {
          const next = applyUpdate(doc, update);
          map.set(id, next);
          return { matchedCount: 1, modifiedCount: 1 };
        }
      }
      return { matchedCount: 0, modifiedCount: 0 };
    },
    async findOneAndDelete(filter) {
      adapter._check();
      for (const [id, doc] of map.entries()) {
        if (matchesFilter(doc, filter)) {
          map.delete(id);
          return { ...doc };
        }
      }
      return null;
    },
    async deleteOne(filter) {
      adapter._check();
      for (const [id, doc] of map.entries()) {
        if (matchesFilter(doc, filter)) {
          map.delete(id);
          return { deletedCount: 1 };
        }
      }
      return { deletedCount: 0 };
    },
    async deleteById(id) {
      adapter._check();
      map.delete(String(id));
    },
    async deleteMany(filter = {}) {
      adapter._check();
      let deleted = 0;
      for (const [id, doc] of Array.from(map.entries())) {
        if (matchesFilter(doc, filter)) {
          map.delete(id);
          deleted++;
        }
      }
      return { deletedCount: deleted };
    }
  };
  return adapter;
}

function makeMockQuery(executor) {
  const q = {
    select: () => q,
    sort: () => q,
    limit: () => q,
    populate: () => q,
    lean: () => q,
    exec: executor,
    then: (res, rej) => executor().then(res, rej),
    catch: (rej) => executor().catch(rej)
  };
  return q;
}

function makeHttpRequest(appInstance, method, url) {
  return new Promise((resolve) => {
    const http = require('http');
    const server = http.createServer(appInstance);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const req = http.request({ hostname: '127.0.0.1', port, path: url, method }, (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          server.close();
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      });
      req.end();
    });
  });
}

test('detectClientPlatform routes web requests to Mongo primary and mobile/Flutter requests to Firebase primary', () => {
  assert.deepEqual(detectClientPlatform({ headers: { 'x-client-platform': 'web' } }), {
    platform: 'web',
    primary: 'mongo',
    secondary: 'firebase'
  });
  assert.deepEqual(detectClientPlatform({ headers: { 'x-client-platform': 'mobile' } }), {
    platform: 'mobile',
    primary: 'firebase',
    secondary: 'mongo'
  });
  assert.deepEqual(detectClientPlatform({ headers: { 'x-client-platform': 'flutter' } }), {
    platform: 'mobile',
    primary: 'firebase',
    secondary: 'mongo'
  });
  assert.deepEqual(detectClientPlatform({ headers: { 'user-agent': 'Dart/3.4 (dart:io)' } }), {
    platform: 'mobile',
    primary: 'firebase',
    secondary: 'mongo'
  });
  assert.deepEqual(detectClientPlatform({ headers: { 'user-agent': 'okhttp/4.12.0' } }), {
    platform: 'mobile',
    primary: 'firebase',
    secondary: 'mongo'
  });
  assert.deepEqual(
    detectClientPlatform({
      headers: {
        'user-agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0',
        origin: 'https://resumind.vercel.app'
      }
    }),
    {
      platform: 'web',
      primary: 'mongo',
      secondary: 'firebase'
    }
  );
  assert.deepEqual(
    detectClientPlatform({ headers: { 'user-agent': 'Mozilla/5.0 Chrome/130.0.0.0' } }),
    {
      platform: 'web',
      primary: 'mongo',
      secondary: 'firebase'
    }
  );
});

test('createDualModel routes writes to primary, mirrors identical _id + password hash, and deletes cleanly', async () => {
  const mongoStore = createInMemoryStore('users', { isUser: true });
  const firebaseStore = createInMemoryStore('users', { isUser: true });

  const DualUser = createDualModel({
    mongoModel: mongoStore,
    firebaseModel: firebaseStore,
    isUserModel: true,
    availability: {
      isMongoConfigured: () => true,
      isMongoReady: () => true,
      isFirebaseConfigured: () => true,
      isFirebaseReady: () => true
    }
  });

  // Web create -> Mongo 1st, mirrored to Firebase with identical _id & single bcrypt hash
  const webUser = await runWithDbRoute(
    { platform: 'web', primary: 'mongo', secondary: 'firebase' },
    () =>
      DualUser.create({
        name: 'Alice Web',
        email: 'alice@example.com',
        password: 'SuperPassword123!'
      })
  );

  const mDoc = mongoStore.getRawMap().get(String(webUser._id));
  const fDoc = firebaseStore.getRawMap().get(String(webUser._id));
  assert.ok(mDoc);
  assert.ok(fDoc);
  assert.equal(mDoc._id, fDoc._id);
  assert.equal(mDoc.password, fDoc.password);
  assert.equal(await bcrypt.compare('SuperPassword123!', fDoc.password), true);

  // Mobile create -> Firebase 1st, mirrored to Mongo
  const fbCallsBefore = firebaseStore.getCalls();
  const mobileUser = await runWithDbRoute(
    { platform: 'mobile', primary: 'firebase', secondary: 'mongo' },
    () =>
      DualUser.create({
        name: 'Bob Flutter',
        email: 'bob@example.com',
        password: 'MobilePassword123!'
      })
  );
  assert.ok(firebaseStore.getCalls() > fbCallsBefore);
  assert.equal(
    mongoStore.getRawMap().get(String(mobileUser._id)).email,
    'bob@example.com'
  );

  // Update under mobile mirrors to Mongo
  await runWithDbRoute(
    { platform: 'mobile', primary: 'firebase', secondary: 'mongo' },
    () => DualUser.findOneAndUpdate({ _id: mobileUser._id }, { $set: { name: 'Bob Updated' } })
  );
  assert.equal(mongoStore.getRawMap().get(String(mobileUser._id)).name, 'Bob Updated');

  // Delete under web mirrors deletion to Firebase
  await runWithDbRoute(
    { platform: 'web', primary: 'mongo', secondary: 'firebase' },
    () => DualUser.deleteOne({ _id: webUser._id })
  );
  assert.equal(mongoStore.getRawMap().has(String(webUser._id)), false);
  assert.equal(firebaseStore.getRawMap().has(String(webUser._id)), false);
});

test('createDualModel automatically falls back to secondary DB when primary goes down', async () => {
  const mongoStore = createInMemoryStore('resumes');
  const firebaseStore = createInMemoryStore('resumes');

  const DualResume = createDualModel({
    mongoModel: mongoStore,
    firebaseModel: firebaseStore,
    availability: {
      isMongoConfigured: () => true,
      isMongoReady: () => true,
      isFirebaseConfigured: () => true,
      isFirebaseReady: () => true
    }
  });

  // Create on web (saved in both Mongo & Firebase)
  const doc = await runWithDbRoute(
    { platform: 'web', primary: 'mongo', secondary: 'firebase' },
    () => DualResume.create({ userId: 'u1', title: 'Fallback Test Resume' })
  );

  // Simulate Mongo outage while Web request arrives
  mongoStore.setFail(true);

  const readFallback = await runWithDbRoute(
    { platform: 'web', primary: 'mongo', secondary: 'firebase' },
    () => DualResume.findById(doc._id).lean()
  );
  assert.equal(readFallback.title, 'Fallback Test Resume');

  // Simulate Firebase outage while Mobile request arrives
  mongoStore.setFail(false);
  firebaseStore.setFail(true);

  const mobileFallbackWrite = await runWithDbRoute(
    { platform: 'mobile', primary: 'firebase', secondary: 'mongo' },
    () => DualResume.create({ userId: 'u2', title: 'Created During Firebase Outage' })
  );
  assert.equal(
    mongoStore.getRawMap().get(String(mobileFallbackWrite._id)).title,
    'Created During Firebase Outage'
  );
});

test('Admin dual-DB routes reject unauthenticated requests with 401', async () => {
  const statusRes = await makeHttpRequest(app, 'GET', '/api/v1/admin/db-status');
  assert.equal(statusRes.status, 401);

  const syncRes = await makeHttpRequest(app, 'POST', '/api/v1/admin/db-sync');
  assert.equal(syncRes.status, 401);
});
