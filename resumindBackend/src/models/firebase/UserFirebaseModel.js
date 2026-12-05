const bcrypt = require('bcryptjs');
const { FirebaseBaseModel, reviveDates } = require('./FirebaseBaseModel');

const WEEKLY_RESUME_LIMIT = 10;
const WEEKLY_ANALYSIS_LIMIT = 10;
const WEEKLY_COVER_LETTER_LIMIT = 10;
const WEEKLY_JOB_SEARCH_LIMIT = 50;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const BCRYPT_REGEX = /^\$2[aby]\$\d{2}\$/;

function computeQuotaSummary(userDoc) {
  const now = Date.now();
  const windowStart =
    userDoc.weeklyUsage && userDoc.weeklyUsage.windowStart
      ? new Date(userDoc.weeklyUsage.windowStart)
      : new Date(now);

  let startMs = windowStart.getTime();
  if (Number.isNaN(startMs)) startMs = now;

  let resumesUsed = (userDoc.weeklyUsage && userDoc.weeklyUsage.resumesCreated) || 0;
  let analysesUsed = (userDoc.weeklyUsage && userDoc.weeklyUsage.analysesRun) || 0;
  let coverLettersUsed = (userDoc.weeklyUsage && userDoc.weeklyUsage.coverLettersGenerated) || 0;
  let jobSearchesUsed = (userDoc.weeklyUsage && userDoc.weeklyUsage.jobSearchesRun) || 0;

  if (now - startMs >= SEVEN_DAYS_MS) {
    startMs = now;
    resumesUsed = 0;
    analysesUsed = 0;
    coverLettersUsed = 0;
    jobSearchesUsed = 0;
  }

  const multiplier = userDoc.planSlug === 'premium' ? 5 : userDoc.planSlug === 'pro' ? 3 : 1;
  const resumesLimit = WEEKLY_RESUME_LIMIT * multiplier;
  const analysesLimit = WEEKLY_ANALYSIS_LIMIT * multiplier;
  const coverLettersLimit = WEEKLY_COVER_LETTER_LIMIT * multiplier;
  const jobSearchesLimit = WEEKLY_JOB_SEARCH_LIMIT * multiplier;

  return {
    resumesLimit,
    resumesUsed,
    resumesRemaining: Math.max(0, resumesLimit - resumesUsed),
    analysesLimit,
    analysesUsed,
    analysesRemaining: Math.max(0, analysesLimit - analysesUsed),
    coverLettersLimit,
    coverLettersUsed,
    coverLettersRemaining: Math.max(0, coverLettersLimit - coverLettersUsed),
    jobSearchesLimit,
    jobSearchesUsed,
    jobSearchesRemaining: Math.max(0, jobSearchesLimit - jobSearchesUsed),
    windowStart: new Date(startMs).toISOString(),
    resetAt: new Date(startMs + SEVEN_DAYS_MS).toISOString()
  };
}

const UserFirebaseModel = new FirebaseBaseModel({
  name: 'User',
  collectionName: 'users',
  dateFields: ['weeklyUsage.windowStart', 'resetPasswordExpires', 'createdAt', 'updatedAt'],
  uniqueKeys: [['email']],
  defaults: () => ({
    role: 'user',
    accountStatus: 'active',
    emailVerified: false,
    emailVerificationTokenHash: null,
    resetPasswordTokenHash: null,
    resetPasswordExpires: null,
    planSlug: 'free',
    profile: {
      headline: '',
      location: '',
      bio: '',
      linkedin: '',
      github: '',
      website: ''
    },
    preferences: {
      targetRoles: [],
      workplaceTypes: ['remote', 'hybrid', 'onsite'],
      locations: [],
      minSalary: null,
      currency: 'USD',
      onboardingCompleted: false
    },
    weeklyUsage: {
      windowStart: new Date(),
      resumesCreated: 0,
      analysesRun: 0,
      coverLettersGenerated: 0,
      jobSearchesRun: 0,
      tailoredVersionsCreated: 0
    }
  }),
  preCreate: async (docData) => {
    const next = { ...docData };
    if (typeof next.email === 'string') {
      next.email = next.email.trim().toLowerCase();
    }
    if (next.password && !BCRYPT_REGEX.test(String(next.password))) {
      const salt = await bcrypt.genSalt(12);
      next.password = await bcrypt.hash(String(next.password), salt);
    }
    return next;
  },
  methods: {
    comparePassword(candidatePassword) {
      return bcrypt.compare(String(candidatePassword || ''), String(this.password || ''));
    },
    getQuotaSummary() {
      return computeQuotaSummary(this);
    },
    async syncWeeklyQuota() {
      const now = Date.now();
      let changed = false;
      if (!this.weeklyUsage || !this.weeklyUsage.windowStart) {
        this.weeklyUsage = {
          windowStart: new Date(now),
          resumesCreated: 0,
          analysesRun: 0,
          coverLettersGenerated: 0,
          jobSearchesRun: 0,
          tailoredVersionsCreated: 0
        };
        changed = true;
      } else {
        const startMs = new Date(this.weeklyUsage.windowStart).getTime();
        if (Number.isNaN(startMs) || now - startMs >= SEVEN_DAYS_MS) {
          this.weeklyUsage.windowStart = new Date(now);
          this.weeklyUsage.resumesCreated = 0;
          this.weeklyUsage.analysesRun = 0;
          this.weeklyUsage.coverLettersGenerated = 0;
          this.weeklyUsage.jobSearchesRun = 0;
          this.weeklyUsage.tailoredVersionsCreated = 0;
          changed = true;
        }
      }
      if (changed && this._id) {
        if (typeof this.save === 'function') {
          await this.save();
        } else {
          await UserFirebaseModel.updateOne(
            { _id: this._id },
            { $set: { weeklyUsage: this.weeklyUsage } }
          );
        }
      }
      return computeQuotaSummary(this);
    },
    toJSON() {
      const plain = reviveDates(
        { ...this },
        new Set(['createdAt', 'updatedAt', 'resetPasswordExpires', 'weeklyUsage.windowStart'])
      );
      delete plain.password;
      delete plain.emailVerificationTokenHash;
      delete plain.resetPasswordTokenHash;
      delete plain.resetPasswordExpires;
      plain.weeklyQuota = computeQuotaSummary(this);
      return plain;
    }
  }
});

UserFirebaseModel.computeQuotaSummary = computeQuotaSummary;
UserFirebaseModel.WEEKLY_RESUME_LIMIT = WEEKLY_RESUME_LIMIT;
UserFirebaseModel.WEEKLY_ANALYSIS_LIMIT = WEEKLY_ANALYSIS_LIMIT;
UserFirebaseModel.WEEKLY_COVER_LETTER_LIMIT = WEEKLY_COVER_LETTER_LIMIT;
UserFirebaseModel.WEEKLY_JOB_SEARCH_LIMIT = WEEKLY_JOB_SEARCH_LIMIT;

module.exports = UserFirebaseModel;
