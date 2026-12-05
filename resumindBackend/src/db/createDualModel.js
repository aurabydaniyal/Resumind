const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { config } = require('../config/env');
const { getDbRoute } = require('../config/dbContext');
const { isFirebaseConfigured, getFirebaseStatus } = require('../config/firebase');
const { toFirestoreData, reviveDates } = require('../models/firebase/FirebaseBaseModel');

const BCRYPT_REGEX = /^\$2[aby]\$\d{2}\$/;

function isValidObjectIdHex(val) {
  return typeof val === 'string' && /^[a-fA-F0-9]{24}$/.test(val);
}

function toObjectIdIfValid(val) {
  if (!val) return val;
  if (val instanceof mongoose.Types.ObjectId) return val;
  if (typeof val === 'object' && val._bsontype === 'ObjectId') return val;
  if (isValidObjectIdHex(String(val))) {
    return new mongoose.Types.ObjectId(String(val));
  }
  return val;
}

function withMirrorTimeout(promise, label = 'mirror') {
  const timeoutMs = config.DUAL_DB_MIRROR_TIMEOUT_MS || 3500;
  let timer;
  const timeoutPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      console.warn(`[DUAL-DB WARNING] ${label} timed out after ${timeoutMs}ms`);
      resolve({ timedOut: true });
    }, timeoutMs);
  });

  return Promise.race([
    Promise.resolve(promise)
      .then((res) => {
        clearTimeout(timer);
        return res;
      })
      .catch((err) => {
        clearTimeout(timer);
        console.warn(`[DUAL-DB WARNING] ${label} error:`, err?.message || err);
        return null;
      }),
    timeoutPromise
  ]);
}

function prepareMongoMirrorDoc(plainDoc, objectIdFields = [], dateFields = []) {
  const cleaned = toFirestoreData(plainDoc);
  const allDates = new Set(['createdAt', 'updatedAt', ...(dateFields || [])]);
  const doc = reviveDates(cleaned, allDates);

  if (doc._id) {
    doc._id = toObjectIdIfValid(String(doc._id));
  }
  for (const field of objectIdFields || []) {
    if (doc[field] !== undefined && doc[field] !== null && doc[field] !== '') {
      doc[field] = toObjectIdIfValid(String(doc[field]));
    }
  }
  if (!doc.createdAt) doc.createdAt = new Date();
  if (!doc.updatedAt) doc.updatedAt = new Date();
  if (doc.__v === undefined) doc.__v = 0;

  return doc;
}

async function mirrorDocToMongo(mongoModel, plainDoc, objectIdFields = [], dateFields = []) {
  if (!mongoModel || !plainDoc || !plainDoc._id) return null;
  const mongoDoc = prepareMongoMirrorDoc(plainDoc, objectIdFields, dateFields);

  if (typeof mongoModel.upsertExactDoc === 'function') {
    return mongoModel.upsertExactDoc(mongoDoc);
  }
  if (mongoModel.collection && typeof mongoModel.collection.replaceOne === 'function') {
    await mongoModel.collection.replaceOne({ _id: mongoDoc._id }, mongoDoc, { upsert: true });
    return mongoDoc;
  }
  return null;
}

async function mirrorDocToFirebase(firebaseModel, plainDoc) {
  if (!firebaseModel || !plainDoc || !plainDoc._id) return null;
  return firebaseModel.upsertExactDoc(plainDoc);
}

class DualQuery {
  constructor(executor) {
    this._executor = executor;
    this._opts = {
      select: null,
      sort: null,
      limit: null,
      populate: [],
      lean: false
    };
  }

  select(fields) {
    this._opts.select = fields;
    return this;
  }

  sort(sortSpec) {
    this._opts.sort = sortSpec;
    return this;
  }

  limit(n) {
    this._opts.limit = n;
    return this;
  }

  populate(field) {
    if (field) this._opts.populate.push(field);
    return this;
  }

  lean() {
    this._opts.lean = true;
    return this;
  }

  exec() {
    return this._executor(this._opts);
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }
}

function executeModelQuery(adapter, methodName, arg, queryOpts) {
  let q = adapter[methodName](arg);
  if (!q) return Promise.resolve(null);
  if (queryOpts.select && typeof q.select === 'function') q = q.select(queryOpts.select);
  if (queryOpts.sort && typeof q.sort === 'function') q = q.sort(queryOpts.sort);
  if (queryOpts.limit && typeof q.limit === 'function') q = q.limit(queryOpts.limit);
  if (queryOpts.populate && queryOpts.populate.length > 0 && typeof q.populate === 'function') {
    for (const p of queryOpts.populate) {
      q = q.populate(p);
    }
  }
  if (queryOpts.lean && typeof q.lean === 'function') q = q.lean();
  return Promise.resolve(q);
}

function createDualModel({
  mongoModel,
  firebaseModel,
  objectIdFields = [],
  dateFields = [],
  isUserModel = false,
  statics = {},
  availability = null
}) {
  const defaultAvailability = {
    isMongoConfigured: () => Boolean(config.MONGODB_URI),
    isMongoReady: () => Boolean(config.MONGODB_URI && mongoose.connection.readyState === 1),
    isFirebaseConfigured: () => isFirebaseConfigured(),
    isFirebaseReady: () => isFirebaseConfigured() && getFirebaseStatus() === 'connected'
  };

  const avail = availability || defaultAvailability;

  function getBackends() {
    const route = getDbRoute();
    const map = { mongo: mongoModel, firebase: firebaseModel };
    const readyMap = {
      mongo: avail.isMongoReady(),
      firebase: avail.isFirebaseReady()
    };
    const configuredMap = {
      mongo: avail.isMongoConfigured(),
      firebase: avail.isFirebaseConfigured()
    };

    const primaryName = route.primary === 'firebase' ? 'firebase' : 'mongo';
    const secondaryName = primaryName === 'firebase' ? 'mongo' : 'firebase';

    // Put preferred primary first if it's ready, otherwise put whichever is ready first, keeping secondary configured as fallback
    const order = [];
    if (readyMap[primaryName] && map[primaryName]) order.push(primaryName);
    if (readyMap[secondaryName] && map[secondaryName]) order.push(secondaryName);

    // If neither reported ready yet (e.g. lazy connect or test stub), still include configured ones in preferred order
    for (const name of [primaryName, secondaryName]) {
      if (!order.includes(name) && configuredMap[name] && map[name]) {
        order.push(name);
      }
    }

    return {
      order,
      map,
      readyMap,
      primaryName,
      secondaryName
    };
  }

  function toPlainObject(doc) {
    if (!doc) return null;
    if (typeof doc.toObject === 'function') {
      return doc.toObject();
    }
    return { ...doc };
  }

  async function mirrorToBackend(targetName, plainDoc) {
    if (!plainDoc || !plainDoc._id) return null;
    if (targetName === 'mongo') {
      if (!avail.isMongoReady() && !avail.isMongoConfigured()) return null;
      return withMirrorTimeout(
        mirrorDocToMongo(mongoModel, plainDoc, objectIdFields, dateFields),
        `${firebaseModel.collectionName}->mongo`
      );
    }
    if (targetName === 'firebase') {
      if (!avail.isFirebaseReady() && !avail.isFirebaseConfigured()) return null;
      return withMirrorTimeout(
        mirrorDocToFirebase(firebaseModel, plainDoc),
        `${firebaseModel.collectionName}->firebase`
      );
    }
    return null;
  }

  async function deleteFromBackend(targetName, idOrFilter) {
    try {
      if (targetName === 'mongo' && avail.isMongoReady()) {
        if (typeof idOrFilter === 'string' || idOrFilter instanceof mongoose.Types.ObjectId) {
          await withMirrorTimeout(
            mongoModel.deleteOne({ _id: toObjectIdIfValid(String(idOrFilter)) }),
            `delete ${firebaseModel.collectionName}->mongo`
          );
        } else {
          await withMirrorTimeout(
            mongoModel.deleteMany(idOrFilter),
            `deleteMany ${firebaseModel.collectionName}->mongo`
          );
        }
      } else if (targetName === 'firebase' && avail.isFirebaseReady()) {
        if (typeof idOrFilter === 'string' || idOrFilter instanceof mongoose.Types.ObjectId) {
          await withMirrorTimeout(
            firebaseModel.deleteById(String(idOrFilter)),
            `delete ${firebaseModel.collectionName}->firebase`
          );
        } else {
          await withMirrorTimeout(
            firebaseModel.deleteMany(idOrFilter),
            `deleteMany ${firebaseModel.collectionName}->firebase`
          );
        }
      }
    } catch {
      // Deletion mirror failures are non-fatal
    }
  }

  function wrapDocument(rawDoc, lean = false) {
    if (!rawDoc) return null;
    const plain = toPlainObject(rawDoc);
    if (plain._id) plain._id = String(plain._id);
    if (lean) return plain;

    const doc = { ...plain };

    Object.defineProperty(doc, 'toObject', {
      enumerable: false,
      value: () => ({ ...doc })
    });

    if (isUserModel && firebaseModel.methods) {
      for (const [fnName, fn] of Object.entries(firebaseModel.methods)) {
        Object.defineProperty(doc, fnName, {
          enumerable: false,
          value: fn.bind(doc)
        });
      }
    } else {
      Object.defineProperty(doc, 'toJSON', {
        enumerable: false,
        value: () => ({ ...doc })
      });
    }

    Object.defineProperty(doc, 'save', {
      enumerable: false,
      value: async () => {
        if (isUserModel && doc.password && !BCRYPT_REGEX.test(String(doc.password))) {
          const salt = await bcrypt.genSalt(12);
          doc.password = await bcrypt.hash(String(doc.password), salt);
        }
        if (!doc._id) {
          doc._id = new mongoose.Types.ObjectId().toString();
        }
        doc.updatedAt = new Date();
        if (!doc.createdAt) doc.createdAt = new Date();

        const { order } = getBackends();
        if (order.length === 0) {
          throw new Error('No database backend is available to save document.');
        }

        const payload = { ...doc };
        let savedOn = null;
        let lastErr = null;

        for (const name of order) {
          try {
            if (name === 'mongo') {
              await mirrorDocToMongo(mongoModel, payload, objectIdFields, dateFields);
            } else {
              await mirrorDocToFirebase(firebaseModel, payload);
            }
            savedOn = name;
            break;
          } catch (err) {
            lastErr = err;
          }
        }

        if (!savedOn) throw lastErr || new Error('Failed to save document to any database');

        const other = savedOn === 'mongo' ? 'firebase' : 'mongo';
        await mirrorToBackend(other, payload);
        return doc;
      }
    });

    return doc;
  }

  // Constructible function so `new User({ ... })` works identically to Mongoose
  function DualModel(data = {}) {
    if (!(this instanceof DualModel)) {
      return new DualModel(data);
    }

    let seed = { ...data };
    if (typeof mongoModel === 'function') {
      try {
        const instance = new mongoModel(data);
        seed = instance.toObject();
      } catch {
        const defaults =
          typeof firebaseModel.defaults === 'function' ? firebaseModel.defaults() : {};
        seed = { ...defaults, ...data };
      }
    } else if (typeof firebaseModel.defaults === 'function') {
      seed = { ...firebaseModel.defaults(), ...data };
    }

    if (!seed._id) seed._id = new mongoose.Types.ObjectId().toString();
    Object.assign(this, seed);
    this._id = String(this._id);

    Object.defineProperty(this, 'toObject', {
      enumerable: false,
      value: () => ({ ...this })
    });

    if (isUserModel && firebaseModel.methods) {
      for (const [fnName, fn] of Object.entries(firebaseModel.methods)) {
        Object.defineProperty(this, fnName, {
          enumerable: false,
          value: fn.bind(this)
        });
      }
    } else {
      Object.defineProperty(this, 'toJSON', {
        enumerable: false,
        value: () => ({ ...this })
      });
    }

    Object.defineProperty(this, 'save', {
      enumerable: false,
      value: async () => {
        const wrapped = wrapDocument(this, false);
        const saved = await wrapped.save();
        Object.assign(this, saved);
        return this;
      }
    });
  }

  DualModel.modelName = firebaseModel.name;
  DualModel.collectionName = firebaseModel.collectionName;
  DualModel.mongoModel = mongoModel;
  DualModel.firebaseModel = firebaseModel;
  DualModel.objectIdFields = objectIdFields;
  DualModel.dateFields = dateFields;

  for (const [k, v] of Object.entries(statics || {})) {
    DualModel[k] = v;
  }

  async function runSingleRead(methodName, arg, queryOpts) {
    const { order, map } = getBackends();
    if (order.length === 0) {
      throw new Error(`No database backend configured for ${DualModel.modelName}.${methodName}`);
    }

    let lastErr = null;
    for (let i = 0; i < order.length; i++) {
      const name = order[i];
      const adapter = map[name];
      try {
        const found = await executeModelQuery(adapter, methodName, arg, queryOpts);
        if (found) {
          // If secondary returned a doc when primary missed (and query wasn't projection-only), backfill primary
          if (i > 0 && !queryOpts.select) {
            const fullRaw = await executeModelQuery(adapter, methodName, arg, { lean: true }).catch(
              () => null
            );
            if (fullRaw && fullRaw._id) {
              await mirrorToBackend(order[0], toPlainObject(fullRaw));
            }
          }
          return wrapDocument(found, queryOpts.lean);
        }
      } catch (err) {
        lastErr = err;
      }
    }

    if (lastErr && order.length === 1) throw lastErr;
    return null;
  }

  DualModel.findById = (id) => {
    return new DualQuery((opts) => runSingleRead('findById', id, opts));
  };

  DualModel.findOne = (filter = {}) => {
    return new DualQuery((opts) => runSingleRead('findOne', filter, opts));
  };

  DualModel.find = (filter = {}) => {
    return new DualQuery(async (opts) => {
      const { order, map } = getBackends();
      if (order.length === 0) {
        throw new Error(`No database backend configured for ${DualModel.modelName}.find`);
      }

      let lastErr = null;
      for (const name of order) {
        try {
          const rows = await executeModelQuery(map[name], 'find', filter, opts);
          if (Array.isArray(rows)) {
            return rows.map((r) => wrapDocument(r, opts.lean));
          }
        } catch (err) {
          lastErr = err;
        }
      }
      if (lastErr) throw lastErr;
      return [];
    });
  };

  DualModel.countDocuments = async (filter = {}) => {
    const { order, map } = getBackends();
    let lastErr = null;
    for (const name of order) {
      try {
        return await map[name].countDocuments(filter);
      } catch (err) {
        lastErr = err;
      }
    }
    if (lastErr) throw lastErr;
    return 0;
  };

  DualModel.create = async (data = {}) => {
    const { order, map } = getBackends();
    if (order.length === 0) {
      throw new Error(`No database backend configured for ${DualModel.modelName}.create`);
    }

    const prepared = { ...data };
    if (!prepared._id) {
      prepared._id = new mongoose.Types.ObjectId().toString();
    } else {
      prepared._id = String(prepared._id);
    }

    if (isUserModel && prepared.password && !BCRYPT_REGEX.test(String(prepared.password))) {
      const salt = await bcrypt.genSalt(12);
      prepared.password = await bcrypt.hash(String(prepared.password), salt);
    }

    let createdDoc = null;
    let createdOn = null;
    let lastErr = null;

    for (const name of order) {
      try {
        const res = await map[name].create(prepared);
        createdDoc = toPlainObject(res);
        createdOn = name;
        break;
      } catch (err) {
        lastErr = err;
        // Propagate validation or duplicate key errors immediately when the chosen primary rejected it cleanly
        if (err && (err.name === 'ValidationError' || err.code === 11000)) {
          throw err;
        }
      }
    }

    if (!createdDoc) throw lastErr || new Error(`Failed to create ${DualModel.modelName}`);

    const other = createdOn === 'mongo' ? 'firebase' : 'mongo';
    await mirrorToBackend(other, createdDoc);
    return wrapDocument(createdDoc, false);
  };

  DualModel.insertMany = async (docs = [], opts = {}) => {
    const { order, map } = getBackends();
    if (order.length === 0) return [];

    const preparedDocs = docs.map((d) => ({
      ...d,
      _id: d._id ? String(d._id) : new mongoose.Types.ObjectId().toString()
    }));

    let inserted = null;
    let insertedOn = null;
    let lastErr = null;

    for (const name of order) {
      try {
        const res = await map[name].insertMany(preparedDocs, opts);
        inserted = Array.isArray(res) ? res.map(toPlainObject) : [];
        insertedOn = name;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!inserted) throw lastErr || new Error(`insertMany failed for ${DualModel.modelName}`);

    const other = insertedOn === 'mongo' ? 'firebase' : 'mongo';
    await Promise.allSettled(inserted.map((doc) => mirrorToBackend(other, doc)));
    return inserted.map((doc) => wrapDocument(doc, false));
  };

  DualModel.findOneAndUpdate = async (filter, update, opts = {}) => {
    const { order, map } = getBackends();
    let updatedDoc = null;
    let updatedOn = null;
    let lastErr = null;

    const finalUpdate = { ...update };
    if (opts.upsert) {
      const existing = await DualModel.findOne(filter).lean().catch(() => null);
      if (!existing && !finalUpdate.$setOnInsert?._id) {
        finalUpdate.$setOnInsert = {
          ...(finalUpdate.$setOnInsert || {}),
          _id: new mongoose.Types.ObjectId().toString()
        };
      }
    }

    for (const name of order) {
      try {
        const res = await map[name].findOneAndUpdate(filter, finalUpdate, {
          ...opts,
          new: true
        });
        updatedDoc = res ? toPlainObject(res) : null;
        updatedOn = name;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!updatedOn && lastErr) throw lastErr;
    if (!updatedDoc) return null;

    const other = updatedOn === 'mongo' ? 'firebase' : 'mongo';
    await mirrorToBackend(other, updatedDoc);
    return wrapDocument(updatedDoc, false);
  };

  DualModel.findByIdAndUpdate = async (id, update, opts = {}) => {
    if (!id) return null;
    return DualModel.findOneAndUpdate({ _id: String(id) }, update, opts);
  };

  DualModel.updateOne = async (filter, update, opts = {}) => {
    const { order, map } = getBackends();
    let result = null;
    let updatedOn = null;
    let lastErr = null;

    for (const name of order) {
      try {
        result = await map[name].updateOne(filter, update, opts);
        updatedOn = name;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!updatedOn && lastErr) throw lastErr;

    const other = updatedOn === 'mongo' ? 'firebase' : 'mongo';
    try {
      const latest = await executeModelQuery(map[updatedOn], 'findOne', filter, { lean: true });
      if (latest) {
        await mirrorToBackend(other, toPlainObject(latest));
      } else {
        await withMirrorTimeout(
          map[other].updateOne(filter, update, opts),
          `updateOne ${firebaseModel.collectionName}->${other}`
        );
      }
    } catch {
      // Non-fatal mirror failure
    }

    return result;
  };

  DualModel.findOneAndDelete = async (filter) => {
    const { order, map } = getBackends();
    let deletedDoc = null;
    let deletedOn = null;
    let lastErr = null;

    for (const name of order) {
      try {
        const res = await map[name].findOneAndDelete(filter);
        deletedDoc = res ? toPlainObject(res) : null;
        deletedOn = name;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!deletedOn && lastErr) throw lastErr;
    if (!deletedDoc) return null;

    const other = deletedOn === 'mongo' ? 'firebase' : 'mongo';
    await deleteFromBackend(other, String(deletedDoc._id));
    return wrapDocument(deletedDoc, false);
  };

  DualModel.deleteOne = async (filter) => {
    const { order, map } = getBackends();
    let targetDoc = null;
    let deletedOn = null;
    let lastErr = null;

    for (const name of order) {
      try {
        targetDoc = await executeModelQuery(map[name], 'findOne', filter, { lean: true }).catch(
          () => null
        );
        const res = await map[name].deleteOne(filter);
        deletedOn = name;
        const other = deletedOn === 'mongo' ? 'firebase' : 'mongo';
        if (targetDoc && targetDoc._id) {
          await deleteFromBackend(other, String(targetDoc._id));
        } else {
          await withMirrorTimeout(map[other].deleteOne(filter), `deleteOne->${other}`);
        }
        return res;
      } catch (err) {
        lastErr = err;
      }
    }

    if (lastErr) throw lastErr;
    return { deletedCount: 0 };
  };

  DualModel.deleteMany = async (filter = {}) => {
    const { order, map } = getBackends();
    let res = null;
    let deletedOn = null;
    let lastErr = null;

    for (const name of order) {
      try {
        res = await map[name].deleteMany(filter);
        deletedOn = name;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!deletedOn && lastErr) throw lastErr;

    const other = deletedOn === 'mongo' ? 'firebase' : 'mongo';
    await deleteFromBackend(other, filter);
    return res || { deletedCount: 0 };
  };

  DualModel.bulkWrite = async (ops = [], opts = {}) => {
    const { order, map } = getBackends();
    if (order.length === 0 || ops.length === 0) return { ok: 1 };

    let res = null;
    let executedOn = null;
    let lastErr = null;

    for (const name of order) {
      try {
        res = await map[name].bulkWrite(ops, opts);
        executedOn = name;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!executedOn && lastErr) throw lastErr;

    const other = executedOn === 'mongo' ? 'firebase' : 'mongo';
    const filters = ops.map((op) => op.updateOne?.filter).filter(Boolean);

    if (filters.length > 0 && (other === 'mongo' ? avail.isMongoReady() : avail.isFirebaseReady())) {
      await withMirrorTimeout(
        (async () => {
          const syncedDocs = await executeModelQuery(
            map[executedOn],
            'find',
            { $or: filters },
            { lean: true }
          );
          if (Array.isArray(syncedDocs) && syncedDocs.length > 0) {
            await Promise.allSettled(
              syncedDocs.map((d) =>
                other === 'mongo'
                  ? mirrorDocToMongo(mongoModel, toPlainObject(d), objectIdFields, dateFields)
                  : mirrorDocToFirebase(firebaseModel, toPlainObject(d))
              )
            );
          }
        })(),
        `bulkWrite ${firebaseModel.collectionName}->${other}`
      );
    }

    return res;
  };

  return DualModel;
}

module.exports = {
  createDualModel,
  mirrorDocToMongo,
  mirrorDocToFirebase,
  prepareMongoMirrorDoc,
  toObjectIdIfValid,
  isValidObjectIdHex
};
