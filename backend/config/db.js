const mongoose = require('mongoose');

let memoryServer = null;
let pending = null;

// Concurrent callers (e.g. several requests hitting a cold serverless instance) share one
// in-flight connection attempt instead of each opening their own.
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!pending) {
    pending = openConnection().finally(() => {
      pending = null;
    });
  }
  return pending;
};

const openConnection = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/cane_advisory';
    
    // Attempt standard connection with 3s timeout
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      console.error(`[Database] MongoDB connection failed: ${err.message}`);
      throw err;
    }
    console.warn(`[Database] Local MongoDB not reachable. Initializing embedded MongoDB server...`);
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memoryUri = memoryServer.getUri();
      const conn = await mongoose.connect(memoryUri);
      console.log(`[Database] Embedded MongoDB Server active at: ${memoryUri}`);
      
      // Auto seed initial data if running in embedded mode
      const { seedData } = require('../seed/seedData');
      setTimeout(async () => {
        try {
          await seedData(false);
        } catch (seedErr) {
          console.error('[Database] Auto-seed note:', seedErr.message);
        }
      }, 500);
      
      return conn;
    } catch (memErr) {
      console.error(`[Database] Error starting embedded MongoDB: ${memErr.message}`);
      if (!process.env.VERCEL) {
        process.exit(1);
      }
    }
  }
};

module.exports = connectDB;
