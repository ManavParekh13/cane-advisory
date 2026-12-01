const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { version } = require('../package.json');

const DB_CHECK_TIMEOUT_MS = 8000;

const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => {
      const t = setTimeout(() => reject(new Error(`DB check timed out after ${ms} ms`)), ms);
      if (t.unref) t.unref();
    })
  ]);

// One cheap real read: estimatedDocumentCount uses collection metadata, so it costs almost
// nothing, but it is genuine database activity (the daily uptime check relies on that to
// keep the free Atlas cluster from being paused for inactivity). The count is not returned.
const checkDatabase = async () => {
  await connectDB();
  await mongoose.connection.db.collection('users').estimatedDocumentCount();
};

// @desc    Liveness + database check for uptime monitoring
// @route   GET /api/health
// @access  Public
// 200 { status: 'ok', db: 'ok', version, commit } when the API can query the database;
// 503 { status: 'error', db: 'down', ... } otherwise, so `curl -f` in the uptime job fails.
exports.health = async (req, res) => {
  let db = 'ok';
  try {
    await withTimeout(checkDatabase(), DB_CHECK_TIMEOUT_MS);
  } catch (err) {
    db = 'down';
    console.error('[Health] DB check failed:', err.message);
  }

  res.set('Cache-Control', 'no-store');
  res.status(db === 'ok' ? 200 : 503).json({
    status: db === 'ok' ? 'ok' : 'error',
    db,
    version,
    commit: process.env.VERCEL_GIT_COMMIT_SHA ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7) : null,
    timestamp: new Date().toISOString()
  });
};
