const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const WEEKLY_RESUME_LIMIT = 10;
const WEEKLY_ANALYSIS_LIMIT = 10;
const WEEKLY_COVER_LETTER_LIMIT = 10;
const WEEKLY_JOB_SEARCH_LIMIT = 50;
const WEEKLY_EMAIL_DRAFT_LIMIT = 25;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const weeklyUsageSchema = new mongoose.Schema(
  {
    windowStart: {
      type: Date,
      default: () => new Date()
    },
    resumesCreated: {
      type: Number,
      default: 0,
      min: 0
    },
    analysesRun: {
      type: Number,
      default: 0,
      min: 0
    },
    coverLettersGenerated: {
      type: Number,
      default: 0,
      min: 0
    },
    jobSearchesRun: {
      type: Number,
      default: 0,
      min: 0
    },
    emailDraftsGenerated: {
      type: Number,
      default: 0,
      min: 0
    },
    tailoredVersionsCreated: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { _id: false }
);

const userProfileSchema = new mongoose.Schema(
  {
    headline: { type: String, trim: true, maxlength: 150, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    bio: { type: String, trim: true, maxlength: 1000, default: '' },
    linkedin: { type: String, trim: true, maxlength: 250, default: '' },
    github: { type: String, trim: true, maxlength: 250, default: '' },
    website: { type: String, trim: true, maxlength: 250, default: '' }
  },
  { _id: false }
);

const userPreferencesSchema = new mongoose.Schema(
  {
    targetRoles: [{ type: String, trim: true, maxlength: 100 }],
    workplaceTypes: [{ type: String, enum: ['remote', 'hybrid', 'onsite'] }],
    locations: [{ type: String, trim: true, maxlength: 100 }],
    minSalary: { type: Number, min: 0, default: null },
    currency: { type: String, trim: true, maxlength: 10, default: 'USD' },
    onboardingCompleted: { type: Boolean, default: false }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters']
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active'
    },
    emailVerified: {
      type: Boolean,
      default: false
    },
    emailVerificationTokenHash: {
      type: String,
      default: null
    },
    resetPasswordTokenHash: {
      type: String,
      default: null
    },
    resetPasswordExpires: {
      type: Date,
      default: null
    },
    planSlug: {
      type: String,
      enum: ['free', 'pro', 'premium'],
      default: 'free'
    },
    profile: {
      type: userProfileSchema,
      default: () => ({})
    },
    preferences: {
      type: userPreferencesSchema,
      default: () => ({
        targetRoles: [],
        workplaceTypes: ['remote', 'hybrid', 'onsite'],
        locations: [],
        minSalary: null,
        currency: 'USD',
        onboardingCompleted: false
      })
    },
    weeklyUsage: {
      type: weeklyUsageSchema,
      default: () => ({
        windowStart: new Date(),
        resumesCreated: 0,
        analysesRun: 0,
        coverLettersGenerated: 0,
        jobSearchesRun: 0,
        emailDraftsGenerated: 0,
        tailoredVersionsCreated: 0
      })
    }
  },
  {
    timestamps: true
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare candidate password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Synchronize weekly window (auto-resets if 7 days have passed)
userSchema.methods.syncWeeklyQuota = async function () {
  const now = Date.now();
  if (!this.weeklyUsage || !this.weeklyUsage.windowStart) {
    this.weeklyUsage = {
      windowStart: new Date(now),
      resumesCreated: 0,
      analysesRun: 0,
      coverLettersGenerated: 0,
      jobSearchesRun: 0,
      emailDraftsGenerated: 0,
      tailoredVersionsCreated: 0
    };
    await this.save();
    return this.getQuotaSummary();
  }

  const startMs = new Date(this.weeklyUsage.windowStart).getTime();
  if (now - startMs >= SEVEN_DAYS_MS) {
    this.weeklyUsage.windowStart = new Date(now);
    this.weeklyUsage.resumesCreated = 0;
    this.weeklyUsage.analysesRun = 0;
    this.weeklyUsage.coverLettersGenerated = 0;
    this.weeklyUsage.jobSearchesRun = 0;
    this.weeklyUsage.emailDraftsGenerated = 0;
    this.weeklyUsage.tailoredVersionsCreated = 0;
    await this.save();
  }

  return this.getQuotaSummary();
};

// Compute structured quota summary for API responses (preserves all v1 keys + adds v2 quotas)
userSchema.methods.getQuotaSummary = function () {
  const now = Date.now();
  const windowStart =
    this.weeklyUsage && this.weeklyUsage.windowStart
      ? new Date(this.weeklyUsage.windowStart)
      : new Date(now);

  let startMs = windowStart.getTime();
  let resumesUsed = (this.weeklyUsage && this.weeklyUsage.resumesCreated) || 0;
  let analysesUsed = (this.weeklyUsage && this.weeklyUsage.analysesRun) || 0;
  let coverLettersUsed = (this.weeklyUsage && this.weeklyUsage.coverLettersGenerated) || 0;
  let jobSearchesUsed = (this.weeklyUsage && this.weeklyUsage.jobSearchesRun) || 0;
  let emailDraftsUsed = (this.weeklyUsage && this.weeklyUsage.emailDraftsGenerated) || 0;

  if (now - startMs >= SEVEN_DAYS_MS) {
    startMs = now;
    resumesUsed = 0;
    analysesUsed = 0;
    coverLettersUsed = 0;
    jobSearchesUsed = 0;
    emailDraftsUsed = 0;
  }

  const multiplier = this.planSlug === 'premium' ? 5 : this.planSlug === 'pro' ? 3 : 1;
  const resumesLimit = WEEKLY_RESUME_LIMIT * multiplier;
  const analysesLimit = WEEKLY_ANALYSIS_LIMIT * multiplier;
  const coverLettersLimit = WEEKLY_COVER_LETTER_LIMIT * multiplier;
  const jobSearchesLimit = WEEKLY_JOB_SEARCH_LIMIT * multiplier;
  const emailDraftsLimit = WEEKLY_EMAIL_DRAFT_LIMIT * multiplier;

  const resetAt = new Date(startMs + SEVEN_DAYS_MS).toISOString();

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
    emailDraftsLimit,
    emailDraftsUsed,
    emailDraftsRemaining: Math.max(0, emailDraftsLimit - emailDraftsUsed),
    windowStart: new Date(startMs).toISOString(),
    resetAt
  };
};

// Never expose password hash or reset tokens in JSON output
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.emailVerificationTokenHash;
  delete user.resetPasswordTokenHash;
  delete user.resetPasswordExpires;
  user.weeklyQuota = this.getQuotaSummary();
  return user;
};

const User = mongoose.model('User', userSchema);
User.WEEKLY_RESUME_LIMIT = WEEKLY_RESUME_LIMIT;
User.WEEKLY_ANALYSIS_LIMIT = WEEKLY_ANALYSIS_LIMIT;
User.WEEKLY_COVER_LETTER_LIMIT = WEEKLY_COVER_LETTER_LIMIT;
module.exports = User;
