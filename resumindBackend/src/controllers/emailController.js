const EmailDraft = require('../models/EmailDraft');
const EmailLog = require('../models/EmailLog');
const emailService = require('../services/emailService');
const { emailDraftCreateSchema, emailDraftUpdateSchema } = require('../validators/workspaceValidators');
const { connectDB } = require('../config/db');

async function getEmailStatus(req, res) {
  res.status(200).json({
    success: true,
    data: {
      smtpConfigured: emailService.isConfigured()
    }
  });
}

async function createDraft(req, res, next) {
  try {
    const validated = emailDraftCreateSchema.parse(req.body);
    await connectDB();
    const draft = await EmailDraft.create({ ...validated, userId: req.user.id });
    res.status(201).json({ success: true, data: { draft } });
  } catch (error) {
    next(error);
  }
}

async function listDrafts(req, res, next) {
  try {
    await connectDB();
    const drafts = await EmailDraft.find({ userId: req.user.id }).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, data: { drafts } });
  } catch (error) {
    next(error);
  }
}

async function updateDraft(req, res, next) {
  try {
    const validated = emailDraftUpdateSchema.parse(req.body);
    await connectDB();
    const draft = await EmailDraft.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: validated },
      { new: true }
    );
    if (!draft) return res.status(404).json({ success: false, error: 'Draft not found.' });
    res.status(200).json({ success: true, data: { draft } });
  } catch (error) {
    next(error);
  }
}

async function deleteDraft(req, res, next) {
  try {
    await connectDB();
    const deleted = await EmailDraft.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ success: false, error: 'Draft not found.' });
    res.status(200).json({ success: true, message: 'Draft deleted' });
  } catch (error) {
    next(error);
  }
}

async function sendDraft(req, res, next) {
  try {
    await connectDB();
    const draft = await EmailDraft.findOne({ _id: req.params.id, userId: req.user.id });
    if (!draft) return res.status(404).json({ success: false, error: 'Email draft not found.' });
    if (!draft.recipientEmail) {
      return res.status(400).json({ success: false, error: 'Recipient email address is required before sending.' });
    }

    try {
      const result = await emailService.sendEmail({
        to: draft.recipientEmail,
        subject: draft.subject,
        text: draft.body
      });

      draft.status = 'sent';
      await draft.save();

      await EmailLog.create({
        userId: req.user.id,
        draftId: draft._id,
        recipient: draft.recipientEmail,
        subject: draft.subject,
        providerMessageId: result.messageId,
        deliveryStatus: 'sent'
      });

      res.status(200).json({
        success: true,
        message: 'Email sent successfully',
        data: { draft, messageId: result.messageId }
      });
    } catch (sendErr) {
      await EmailLog.create({
        userId: req.user.id,
        draftId: draft._id,
        recipient: draft.recipientEmail,
        subject: draft.subject,
        deliveryStatus: 'failed',
        error: sendErr.message
      }).catch(() => {});
      throw sendErr;
    }
  } catch (error) {
    next(error);
  }
}

async function listLogs(req, res, next) {
  try {
    await connectDB();
    const logs = await EmailLog.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, data: { logs } });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getEmailStatus,
  createDraft,
  listDrafts,
  updateDraft,
  deleteDraft,
  sendDraft,
  listLogs
};
