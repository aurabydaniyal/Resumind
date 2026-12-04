const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditEvent = require('../models/AuditEvent');
const { config } = require('../config/env');
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema
} = require('../validators/authValidators');
const { connectDB } = require('../config/db');
const emailService = require('../services/emailService');

function generateToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role || 'user' },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );
}

function hashToken(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

async function register(req, res, next) {
  try {
    const validated = registerSchema.parse(req.body);
    await connectDB();

    const existing = await User.findOne({ email: validated.email });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'An account with that email address already exists.'
      });
    }

    const role = config.ADMIN_EMAILS.includes(validated.email) ? 'admin' : 'user';
    const rawVerifyToken = crypto.randomBytes(24).toString('hex');

    const user = await User.create({
      ...validated,
      role,
      emailVerificationTokenHash: hashToken(rawVerifyToken)
    });
    await user.syncWeeklyQuota();
    const token = generateToken(user);

    // Optional verification email if SMTP configured
    if (emailService.isConfigured()) {
      emailService
        .sendEmail({
          to: user.email,
          subject: 'Verify your Resumind AI account',
          text: `Welcome to Resumind AI! Verify your account using token: ${rawVerifyToken} or visit ${config.CLIENT_URL}/account?verify=${rawVerifyToken}`
        })
        .catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const validated = loginSchema.parse(req.body);
    await connectDB();

    const user = await User.findOne({ email: validated.email });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.'
      });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({
        success: false,
        error: 'This account has been suspended. Please contact support.'
      });
    }

    const isMatch = await user.comparePassword(validated.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.'
      });
    }

    if (config.ADMIN_EMAILS.includes(user.email) && user.role !== 'admin') {
      user.role = 'admin';
      await user.save();
    }

    await user.syncWeeklyQuota();
    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    await connectDB();
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User account not found'
      });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({
        success: false,
        error: 'This account has been suspended.'
      });
    }

    await user.syncWeeklyQuota();

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
        quota: user.getQuotaSummary()
      }
    });
  } catch (error) {
    next(error);
  }
}

async function logout(req, res) {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
}

async function forgotPassword(req, res, next) {
  try {
    const validated = forgotPasswordSchema.parse(req.body);
    await connectDB();

    const user = await User.findOne({ email: validated.email });
    if (user && user.accountStatus !== 'suspended') {
      const rawToken = crypto.randomBytes(24).toString('hex');
      user.resetPasswordTokenHash = hashToken(rawToken);
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      if (emailService.isConfigured()) {
        emailService
          .sendEmail({
            to: user.email,
            subject: 'Resumind AI Password Reset',
            text: `Reset your password using this link: ${config.CLIENT_URL}/login?resetToken=${rawToken}\nThis token expires in 1 hour.`
          })
          .catch(() => {});
      }
    }

    // Generic response prevents account enumeration
    res.status(200).json({
      success: true,
      message:
        'If an account exists with that email, password recovery instructions have been processed.'
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const validated = resetPasswordSchema.parse(req.body);
    await connectDB();

    const tokenHash = hashToken(validated.token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Password reset token is invalid or has expired.'
      });
    }

    user.password = validated.newPassword;
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpires = null;
    await user.save();

    AuditEvent.create({
      actorId: user._id,
      action: 'auth.password_reset',
      outcome: 'success'
    }).catch(() => {});

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You may now sign in.'
    });
  } catch (error) {
    next(error);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const validated = verifyEmailSchema.parse(req.body);
    await connectDB();

    const user = await User.findOne({
      emailVerificationTokenHash: hashToken(validated.token)
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email verification token.'
      });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully.'
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail
};
