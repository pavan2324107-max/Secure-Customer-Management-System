const env = require('../config/env');
const { getTransporter } = require('../config/mailer');

// Safe wrapper: SMTP failures never crash core application flows
async function sendEmail({ to, subject, text, html }) {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      reason: 'SMTP not configured in backend/.env (safe dev fallback)',
    };
  }
  try {
    await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });
    return { sent: true, reason: null };
  } catch (err) {
    console.warn('[EMAIL] Delivery failed safely:', err.message);
    return { sent: false, reason: 'Email delivery failed; check SMTP settings' };
  }
}

async function sendWelcomeEmail(user) {
  return sendEmail({
    to: user.email,
    subject: 'Welcome to Secure Customer Management System (SCMS)',
    text: `Hello ${user.name},\n\nYour SCMS account (${user.role}) has been created successfully.\n\nRegards,\nSCMS Team`,
  });
}

async function sendFollowUpReminder(recipient, followUp, customer) {
  const due = new Date(followUp.scheduledAt).toLocaleString();
  return sendEmail({
    to: recipient.email,
    subject: `Follow-up Reminder: ${followUp.title}`,
    text: `Hello ${recipient.name},\n\nReminder for customer ${customer.fullName} (${customer.customerCode}):\nTask: ${followUp.title}\nDue: ${due}\nPriority: ${followUp.priority}\n\nRegards,\nSCMS Alerts`,
  });
}

async function sendPasswordResetEmail(user, resetLink) {
  return sendEmail({
    to: user.email,
    subject: 'Reset Your SCMS Password',
    text: `Hello ${user.name},\n\nWe received a request to reset your SCMS password.\nClick the link below (valid for 15 minutes):\n${resetLink}\n\nIf you did not request this, you can safely ignore this email.\n\nRegards,\nSCMS Security`,
  });
}

async function sendTestEmail(adminUser) {
  return sendEmail({
    to: adminUser.email,
    subject: 'SCMS SMTP Test Notification',
    text: `Hello ${adminUser.name},\n\nYour SCMS Nodemailer configuration is working properly.`,
  });
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendFollowUpReminder,
  sendPasswordResetEmail,
  sendTestEmail,
};
