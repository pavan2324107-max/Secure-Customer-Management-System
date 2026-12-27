const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  bcryptSaltRounds: Math.max(10, Number(process.env.BCRYPT_SALT_ROUNDS) || 12),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'SCMS Alerts <no-reply@scms.local>',
  },
  brevo: {
    apiKey: process.env.BREVO_API_KEY || '',
    senderEmail: process.env.BREVO_SENDER_EMAIL || '',
    senderName: process.env.BREVO_SENDER_NAME || 'SCMS Alerts',
  },
  mailWebhook: {
    url: process.env.MAIL_WEBHOOK_URL || '',
    secret: process.env.MAIL_WEBHOOK_SECRET || '',
  },
  adminSeed: {
    name: process.env.ADMIN_NAME || 'System Admin',
    email: process.env.ADMIN_EMAIL || '',
    password: process.env.ADMIN_PASSWORD || '',
  },
  maxPhotoSizeBytes: (Number(process.env.MAX_PHOTO_SIZE_MB) || 2) * 1024 * 1024,
  maxCsvSizeBytes: (Number(process.env.MAX_CSV_SIZE_MB) || 5) * 1024 * 1024,
  uploadsDir: path.resolve(__dirname, '../../uploads'),
  logsDir: path.resolve(__dirname, '../../logs'),
};

function isJwtSecretStrong() {
  return Boolean(
    env.jwtSecret &&
      env.jwtSecret.length >= 32 &&
      !env.jwtSecret.includes('replace_with_a_strong')
  );
}

module.exports = { ...env, isJwtSecretStrong };
