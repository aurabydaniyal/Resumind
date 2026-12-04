const nodemailer = require('nodemailer');
const { config } = require('../config/env');

class EmailService {
  isConfigured() {
    return Boolean(
      config.SMTP_HOST &&
        config.SMTP_USER &&
        config.SMTP_PASSWORD &&
        config.SMTP_HOST.trim() &&
        config.SMTP_USER.trim() &&
        config.SMTP_PASSWORD.trim()
    );
  }

  getSenderAddress() {
    return (config.EMAIL_FROM || config.SMTP_USER || '').trim();
  }

  async sendEmail({ to, subject, text, html, replyTo }) {
    if (!this.isConfigured()) {
      const err = new Error(
        'SMTP email delivery is not configured yet. You can copy your draft or open it in your default mail client.'
      );
      err.statusCode = 503;
      err.code = 'SMTP_NOT_CONFIGURED';
      throw err;
    }

    const transporter = nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT || 587,
      secure: Number(config.SMTP_PORT) === 465,
      auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASSWORD
      }
    });

    const info = await transporter.sendMail({
      from: this.getSenderAddress(),
      to,
      subject,
      text,
      ...(html ? { html } : {}),
      ...(replyTo ? { replyTo } : {})
    });

    return {
      messageId: info.messageId || null,
      accepted: info.accepted || []
    };
  }
}

module.exports = new EmailService();
