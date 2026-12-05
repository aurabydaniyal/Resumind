const mongoose = require('mongoose');
const { getFirestoreDb, connectFirebase } = require('../../config/firebase');

function generateId() {
  return new mongoose.Types.ObjectId().toString();
}

function isObjectIdLike(val) {
  return Boolean(
    val &&
      typeof val === 'object' &&
      (val._bsontype === 'ObjectId' || val.constructor?.name === 'ObjectId')
  );
}

function isPlainObject(val) {
  return Boolean(
    val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      !(val instanceof Date) &&
      !(val instanceof RegExp) &&
      !isObjectIdLike(val) &&
      typeof val.toDate !== 'function'
  );
}

function normalizeComparable(val) {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (val instanceof Date) return val.getTime();
  if (typeof val.toDate === 'function') return val.toDate().getTime();
  if (isObjectIdLike(val)) return String(val);
  return val;
}

function toFirestoreData(value) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value?.toDate === 'function') return value.toDate().toISOString();
  if (isObjectIdLike(value)) return String(value);
  if (Array.isArray(value)) {
    return value.map((item) => toFirestoreData(item)).filter((item) => item !== undefined);
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || typeof v === 'function') continue;
      const cleaned = toFirestoreData(v);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    }
    return out;
  }
  return value;
}

function reviveDates(value, dateFields = new Set(), prefix = '') {
  if (value === null || value === undefined) return value;
  if (typeof value?.toDate === 'function') return value.toDate();
  if (Array.isArray(value)) {
    return value.map((item) => reviveDates(item, dateFields, prefix));
  }
  if (typeof value === 'object' && !(value instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const fullPath = prefix ? `${prefix}.${k}` : k;
      if (typeof v?.toDate === 'function') {
        out[k] = v.toDate();
      } else if (dateFields.has(fullPath) || dateFields.has(k)) {
        out[k] = v ? new Date(v) : null;
      } else if (isPlainObject(v) || Array.isArray(v)) {
        out[k] = reviveDates(v, dateFields, fullPath);
      } else {
        out[k] = v;
      }
    }
    return out;
  }
  return value;
}

function deepClone(obj) {
  return reviveDates(toFirestoreData(obj), new Set(['createdAt', 'updatedAt']));
}

function getNested(obj, path) {
  if (!obj || !path) return undefined;
  const parts = String(path).split('.');
  let curr = obj;
  for (const part of parts) {
    if (curr === null || curr === undefined) return undefined;
    curr = curr[part];
  }
  return curr;
}

function setNested(obj, path, val) {
  const parts = String(path).split('.');
  let curr = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!curr[key] || typeof curr[key] !== 'object') {
      curr[key] = {};
    }
    curr = curr[key];
  }
  curr[parts[parts.length - 1]] = val;
}

function matchesCondition(actual, expected) {
  if (expected instanceof RegExp) {
    return typeof actual === 'string' && expected.test(actual);
  }
  if (isPlainObject(expected)) {
    const compActual = normalizeComparable(actual);
    for (const [op, opVal] of Object.entries(expected)) {
      const compExpected = normalizeComparable(opVal);
      if (op === '$gt' && !(compActual > compExpected)) return false;
      if (op === '$gte' && !(compActual >= compExpected)) return false;
      if (op === '$lt' && !(compActual < compExpected)) return false;
      if (op === '$lte' && !(compActual <= compExpected)) return false;
      if (op === '$ne' && compActual === compExpected) return false;
      if (op === '$in') {
        const list = Array.isArray(opVal) ? opVal.map(normalizeComparable) : [];
        if (!list.includes(compActual)) return false;
      }
    }
    return true;
  }
  return normalizeComparable(actual) === normalizeComparable(expected);
}

function matchesFilter(doc, filter = {}) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, expected] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(expected)) {
      const anyMatch = expected.some((sub) => matchesFilter(doc, sub));
      if (!anyMatch) return false;
      continue;
    }
    const actual = getNested(doc, key);
    if (!matchesCondition(actual, expected)) return false;
  }
  return true;
}

function applyUpdate(doc, update = {}) {
  const next = { ...doc };
  if (update.$set && typeof update.$set === 'object') {
    for (const [k, v] of Object.entries(update.$set)) {
      setNested(next, k, v);
    }
  }
  if (update.$inc && typeof update.$inc === 'object') {
    for (const [k, v] of Object.entries(update.$inc)) {
      const current = Number(getNested(next, k) || 0);
      setNested(next, k, current + Number(v || 0));
    }
  }
  for (const [k, v] of Object.entries(update)) {
    if (!k.startsWith('$')) {
      setNested(next, k, v);
    }
  }
  next.updatedAt = new Date();
  return next;
}

function applySelect(doc, selectStr) {
  if (!doc || !selectStr || typeof selectStr !== 'string') return doc;
  const tokens = selectStr.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return doc;

  const isExclusion = tokens.every((t) => t.startsWith('-'));
  if (isExclusion) {
    const out = { ...doc };
    for (const t of tokens) {
      delete out[t.slice(1)];
    }
    return out;
  }

  const out = { _id: doc._id };
  let excludeId = false;
  for (const t of tokens) {
    if (t === '-_id') {
      excludeId = true;
      continue;
    }
    const clean = t.startsWith('+') ? t.slice(1) : t;
    if (Object.prototype.hasOwnProperty.call(doc, clean)) {
      out[clean] = doc[clean];
    }
  }
  if (excludeId) delete out._id;
  return out;
}

function applySort(docs, sortSpec) {
  if (!sortSpec || typeof sortSpec !== 'object') return docs;
  const entries = Object.entries(sortSpec);
  if (entries.length === 0) return docs;

  return [...docs].sort((a, b) => {
    for (const [field, dir] of entries) {
      const direction = dir === -1 || dir === 'desc' ? -1 : 1;
      const av = normalizeComparable(getNested(a, field));
      const bv = normalizeComparable(getNested(b, field));
      if (av === bv) continue;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      if (typeof av === 'string' && typeof bv === 'string') {
        return av.localeCompare(bv) * direction;
      }
      return (av < bv ? -1 : 1) * direction;
    }
    return 0;
  });
}

class FirebaseQuery {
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

class FirebaseBaseModel {
  constructor(options) {
    this.name = options.name;
    this.collectionName = options.collectionName;
    this.defaults = options.defaults || (() => ({}));
    this.dateFields = new Set([
      'createdAt',
      'updatedAt',
      ...(options.dateFields || [])
    ]);
    this.populateMap = options.populateMap || {};
    this.uniqueKeys = options.uniqueKeys || [];
    this.preCreate = options.preCreate || null;
    this.methods = options.methods || {};
  }

  async _getCollection() {
    let db = getFirestoreDb();
    if (!db) {
      const res = await connectFirebase();
      db = res.db;
    }
    if (!db) {
      throw new Error(`Firestore is not initialized for collection ${this.collectionName}`);
    }
    return db.collection(this.collectionName);
  }

  _fromSnapshot(snap) {
    if (!snap || !snap.exists) return null;
    const raw = snap.data() || {};
    const revived = reviveDates(raw, this.dateFields);
    revived._id = revived._id ? String(revived._id) : snap.id;
    return this._attachMethods(revived);
  }

  _attachMethods(doc) {
    if (!doc) return null;
    const wrapped = { ...doc };
    Object.defineProperty(wrapped, 'toObject', {
      enumerable: false,
      value: () => deepClone(doc)
    });
    Object.defineProperty(wrapped, 'toJSON', {
      enumerable: false,
      value: () => {
        if (typeof this.methods.toJSON === 'function') {
          return this.methods.toJSON.call(wrapped);
        }
        return deepClone(doc);
      }
    });
    for (const [fnName, fn] of Object.entries(this.methods)) {
      if (fnName === 'toJSON') continue;
      Object.defineProperty(wrapped, fnName, {
        enumerable: false,
        value: fn.bind(wrapped)
      });
    }
    return wrapped;
  }

  async _fetchMatchingDocs(filter = {}) {
    const col = await this._getCollection();

    // Fast path 1: direct ID lookup
    if (filter && filter._id != null && !isPlainObject(filter._id)) {
      const idStr = String(filter._id);
      const snap = await col.doc(idStr).get();
      if (!snap.exists) return [];
      const doc = this._fromSnapshot(snap);
      return matchesFilter(doc, filter) ? [doc] : [];
    }

    // Fast path 2: single equality filter (avoids any Firestore composite index requirement)
    const priorityOrder = ['userId', 'email', 'provider', 'providerId', 'slug', 'boardIdentifier'];
    let singleField = null;
    let singleValue = null;

    if (filter && typeof filter === 'object') {
      const candidateKeys = Object.keys(filter).filter(
        (k) =>
          !k.startsWith('$') &&
          !k.includes('.') &&
          filter[k] !== undefined &&
          !isPlainObject(filter[k]) &&
          !(filter[k] instanceof RegExp)
      );

      for (const preferred of priorityOrder) {
        if (candidateKeys.includes(preferred)) {
          singleField = preferred;
          singleValue = normalizeComparable(filter[preferred]);
          break;
        }
      }
      if (!singleField && candidateKeys.length > 0) {
        const first = candidateKeys[0];
        singleField = first;
        singleValue = normalizeComparable(filter[first]);
      }
    }

    const snap = singleField
      ? await col.where(singleField, '==', singleValue).get()
      : await col.get();

    const docs = [];
    snap.forEach((docSnap) => {
      const parsed = this._fromSnapshot(docSnap);
      if (parsed && matchesFilter(parsed, filter)) {
        docs.push(parsed);
      }
    });
    return docs;
  }

  async _applyQueryOptions(docs, opts = {}, isSingle = false) {
    let list = [...docs];

    if (opts.sort) {
      list = applySort(list, opts.sort);
    }

    if (typeof opts.limit === 'number' && opts.limit > 0) {
      list = list.slice(0, opts.limit);
    }

    if (opts.populate && opts.populate.length > 0) {
      for (const field of opts.populate) {
        const refModel = this.populateMap[field];
        if (!refModel) continue;
        const uniqueIds = Array.from(
          new Set(list.map((d) => d[field]).filter(Boolean).map(String))
        );
        if (uniqueIds.length > 0) {
          const refDocs = await Promise.all(
            uniqueIds.map((id) => refModel.findById(id).lean().catch(() => null))
          );
          const refMap = new Map(refDocs.filter(Boolean).map((r) => [String(r._id), r]));
          list = list.map((d) => ({
            ...d,
            [field]: d[field] ? refMap.get(String(d[field])) || null : null
          }));
        }
      }
    }

    if (opts.select) {
      list = list.map((d) => applySelect(d, opts.select));
    }

    if (!opts.lean) {
      list = list.map((d) => this._attachMethods(d));
    }

    if (isSingle) {
      return list[0] || null;
    }
    return list;
  }

  findById(id) {
    return new FirebaseQuery(async (opts) => {
      if (!id) return null;
      const docs = await this._fetchMatchingDocs({ _id: String(id) });
      return this._applyQueryOptions(docs, opts, true);
    });
  }

  findOne(filter = {}) {
    return new FirebaseQuery(async (opts) => {
      const docs = await this._fetchMatchingDocs(filter);
      return this._applyQueryOptions(docs, opts, true);
    });
  }

  find(filter = {}) {
    return new FirebaseQuery(async (opts) => {
      const docs = await this._fetchMatchingDocs(filter);
      return this._applyQueryOptions(docs, opts, false);
    });
  }

  async countDocuments(filter = {}) {
    const docs = await this._fetchMatchingDocs(filter);
    return docs.length;
  }

  async create(data) {
    const col = await this._getCollection();
    const now = new Date();
    const baseDefaults = typeof this.defaults === 'function' ? this.defaults() : { ...this.defaults };
    let docData = {
      ...baseDefaults,
      ...data
    };

    if (this.preCreate) {
      docData = await this.preCreate(docData);
    }

    const docId = docData._id ? String(docData._id) : generateId();
    docData._id = docId;
    docData.createdAt = docData.createdAt ? new Date(docData.createdAt) : now;
    docData.updatedAt = docData.updatedAt ? new Date(docData.updatedAt) : now;

    const serialized = toFirestoreData(docData);
    await col.doc(docId).set(serialized);

    const revived = reviveDates(serialized, this.dateFields);
    revived._id = docId;
    return this._attachMethods(revived);
  }

  async insertMany(docs = []) {
    const created = [];
    for (const item of docs) {
      try {
        const doc = await this.create(item);
        created.push(doc);
      } catch {
        // Ignore individual duplicate failures when ordered: false semantics are desired
      }
    }
    return created;
  }

  async upsertExactDoc(plainDoc) {
    if (!plainDoc || !plainDoc._id) {
      return this.create(plainDoc || {});
    }
    const col = await this._getCollection();
    const docId = String(plainDoc._id);
    const serialized = toFirestoreData({ ...plainDoc, _id: docId });
    await col.doc(docId).set(serialized, { merge: false });
    const revived = reviveDates(serialized, this.dateFields);
    revived._id = docId;
    return this._attachMethods(revived);
  }

  async findOneAndUpdate(filter, update, opts = {}) {
    const col = await this._getCollection();
    const existing = await this.findOne(filter).lean();

    if (!existing) {
      if (!opts.upsert) return null;
      const seed = {};
      if (filter && typeof filter === 'object') {
        for (const [k, v] of Object.entries(filter)) {
          if (!k.startsWith('$') && !isPlainObject(v)) {
            seed[k] = v;
          }
        }
      }
      const combined = applyUpdate(seed, update);
      if (update.$setOnInsert) {
        Object.assign(combined, update.$setOnInsert);
      }
      return this.create(combined);
    }

    const updated = applyUpdate(existing, update);
    const docId = String(existing._id);
    updated._id = docId;
    const serialized = toFirestoreData(updated);
    await col.doc(docId).set(serialized, { merge: false });
    const revived = reviveDates(serialized, this.dateFields);
    revived._id = docId;
    return this._attachMethods(revived);
  }

  async findByIdAndUpdate(id, update, opts = {}) {
    if (!id) return null;
    return this.findOneAndUpdate({ _id: String(id) }, update, opts);
  }

  async updateOne(filter, update, opts = {}) {
    const updated = await this.findOneAndUpdate(filter, update, opts);
    return {
      matchedCount: updated ? 1 : 0,
      modifiedCount: updated ? 1 : 0,
      upsertedCount: 0
    };
  }

  async findOneAndDelete(filter) {
    const col = await this._getCollection();
    const existing = await this.findOne(filter).lean();
    if (!existing) return null;
    await col.doc(String(existing._id)).delete();
    return this._attachMethods(existing);
  }

  async deleteOne(filter) {
    const deleted = await this.findOneAndDelete(filter);
    return { deletedCount: deleted ? 1 : 0 };
  }

  async deleteMany(filter = {}) {
    const col = await this._getCollection();
    const matches = await this._fetchMatchingDocs(filter);
    let count = 0;
    for (let i = 0; i < matches.length; i += 400) {
      const batch = col.firestore.batch();
      const slice = matches.slice(i, i + 400);
      for (const doc of slice) {
        batch.delete(col.doc(String(doc._id)));
        count++;
      }
      await batch.commit();
    }
    return { deletedCount: count };
  }

  async deleteById(id) {
    if (!id) return;
    const col = await this._getCollection();
    await col.doc(String(id)).delete();
  }

  async listAll() {
    const col = await this._getCollection();
    const snap = await col.get();
    const docs = [];
    snap.forEach((docSnap) => {
      const parsed = this._fromSnapshot(docSnap);
      if (parsed) docs.push(deepClone(parsed));
    });
    return docs;
  }

  async bulkWrite(ops = []) {
    for (const op of ops) {
      if (op.updateOne) {
        const { filter, update, upsert } = op.updateOne;
        await this.findOneAndUpdate(filter, update, { upsert: Boolean(upsert), new: true }).catch(
          () => {}
        );
      }
    }
    return { ok: 1 };
  }
}

module.exports = {
  FirebaseBaseModel,
  FirebaseQuery,
  generateId,
  toFirestoreData,
  reviveDates,
  matchesFilter,
  applyUpdate
};
