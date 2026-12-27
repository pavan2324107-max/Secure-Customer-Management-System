const env = require('../config/env');
const { getTransporter } = require('../config/mailer');

function isEmailConfigured() {
  return Boolean(
    env.mailWebhook.url || env.brevo.apiKey || (env.smtp.host && env.smtp.user && env.smtp.pass)
  );
}

// HTTPS Google Apps Script relay (port 443) — sends from your own Gmail on Render Free Tier
async function sendViaWebhook({ to, subject, text, html }) {
  try {
    const response = await fetch(env.mailWebhook.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        secret: env.mailWebhook.secret,
        to,
        subject,
        text,
        ...(html ? { html } : {}),
      }),
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });
    const raw = await response.text().catch(() => '');
    let parsed = null;
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = null;
    }
    if (!response.ok || (parsed && parsed.ok === false)) {
      const detail = parsed?.error || `HTTP ${response.status}`;
      console.warn('[EMAIL] Mail webhook delivery failed:', String(detail).slice(0, 200));
      return { sent: false, reason: 'Email delivery failed; check mail webhook settings' };
    }
    if (!parsed || parsed.ok !== true) {
      console.warn('[EMAIL] Mail webhook returned unexpected response (check Web App access is Anyone)');
      return { sent: false, reason: 'Mail webhook did not confirm delivery' };
    }
    return { sent: true, reason: null };
  } catch (err) {
    console.warn('[EMAIL] Mail webhook request failed safely:', err.message);
    return { sent: false, reason: 'Email delivery failed; check mail webhook URL' };
  }
}

function resolveBrevoSender() {
  if (env.brevo.senderEmail) {
    return { name: env.brevo.senderName || 'SCMS Alerts', email: env.brevo.senderEmail.trim() };
  }
  const match = String(env.smtp.from || '').match(/^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1].trim() || 'SCMS Alerts', email: match[2].trim() };
  }
  if (env.smtp.user && env.smtp.user.includes('@')) {
    return { name: env.brevo.senderName || 'SCMS Alerts', email: env.smtp.user.trim() };
  }
  return null;
}

// HTTPS Email API (port 443) — works on Render Free Tier where SMTP ports 25/465/587 are blocked
async function sendViaBrevo({ to, subject, text, html }) {
  const sender = resolveBrevoSender();
  if (!sender) {
    return {
      sent: false,
      reason: 'BREVO_SENDER_EMAIL (or SMTP_FROM/SMTP_USER) is missing for Brevo delivery',
    };
  }
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': env.brevo.apiKey,
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject,
        textContent: text,
        ...(html ? { htmlContent: html } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.warn(`[EMAIL] Brevo delivery failed (${response.status}):`, detail.slice(0, 200));
      return { sent: false, reason: 'Email delivery failed; check Brevo API settings' };
    }
    return { sent: true, reason: null };
  } catch (err) {
    console.warn('[EMAIL] Brevo request failed safely:', err.message);
    return { sent: false, reason: 'Email delivery failed; check Brevo API connectivity' };
  }
}

// Safe wrapper: email failures never crash core application flows
async function sendEmail({ to, subject, text, html }) {
  if (env.mailWebhook.url) {
    return sendViaWebhook({ to, subject, text, html });
  }
  if (env.brevo.apiKey) {
    return sendViaBrevo({ to, subject, text, html });
  }
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      reason: 'Email service not configured in backend/.env (safe dev fallback)',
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

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendPasswordResetEmail(user, resetLink) {
  const safeName = escapeHtml(user.name);
  const safeLink = escapeHtml(resetLink);
  return sendEmail({
    to: user.email,
    subject: 'Reset Your SCMS Password',
    text: `Hello ${user.name},\n\nWe received a request to reset your SCMS password.\nClick the link below (valid for 15 minutes):\n${resetLink}\n\nIf you did not request this, you can safely ignore this email.\n\nRegards,\nSCMS Security`,
    html: `<p>Hello ${safeName},</p><p>We received a request to reset your SCMS password. Click the button below (valid for 15 minutes):</p><p><a href="${safeLink}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;">Reset Password</a></p><p>Or copy this link into your browser:<br>${safeLink}</p><p>If you did not request this, you can safely ignore this email.</p><p>Regards,<br>SCMS Security</p>`,
  });
}

async function sendTestEmail(adminUser) {
  return sendEmail({
    to: adminUser.email,
    subject: 'SCMS Email Test Notification',
    text: `Hello ${adminUser.name},\n\nYour SCMS email configuration is working properly.`,
  });
}

module.exports = {
  isEmailConfigured,
  sendEmail,
  sendWelcomeEmail,
  sendFollowUpReminder,
  sendPasswordResetEmail,
  sendTestEmail,
};
