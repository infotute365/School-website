const isProd = process.env.NODE_ENV === 'production';

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('change-me'))) {
  // Fail loudly in production instead of silently signing sessions with a guessable key.
  if (process.env.NEXT_PHASE !== 'phase-production-build') {
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters in production.');
  }
}

export const env = {
  isProd,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/school_cms',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-insecure-secret-do-not-use-in-production',
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || '',
  CRON_SECRET: process.env.CRON_SECRET || '',
  SITE_URL: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  CLOUDINARY: {
    cloud: process.env.CLOUDINARY_CLOUD_NAME || '',
    key: process.env.CLOUDINARY_API_KEY || '',
    secret: process.env.CLOUDINARY_API_SECRET || '',
  },
  SMTP: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'School Website <no-reply@example.com>',
  },
  ADMIN_NOTIFY_EMAIL: process.env.ADMIN_NOTIFY_EMAIL || '',
  INSECURE_COOKIES: process.env.INSECURE_COOKIES === 'true',
  LIMITS: { image: 10 * 1024 * 1024, document: 15 * 1024 * 1024, office: 15 * 1024 * 1024, video: 60 * 1024 * 1024 },
};
