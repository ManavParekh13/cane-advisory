const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { getJwtSecret } = require('./config/jwt');
const { errorHandler } = require('./middleware/errorMiddleware');
const { startSensorSimulator } = require('./services/sensorSimulator');

// Load environment variables
dotenv.config();

// Fail fast on a missing JWT_SECRET in production / on Vercel (throws with a clear message).
getJwtSecret();

// Initialize express app
const app = express();

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enable CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health check endpoints
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SmartSugar – AI Irrigation Advisory System API is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      farms: '/api/farms',
      plots: '/api/plots',
      sensors: '/api/sensors',
      irrigation: '/api/irrigation',
      recommendations: '/api/recommendations',
      weather: '/api/weather',
      alerts: '/api/alerts',
      assistant: '/api/assistant',
      users: '/api/users',
      stats: '/api/stats'
    }
  });
});

// Health check connects to the DB itself so it can report 'down' instead of erroring.
app.get('/api/health', require('./controllers/healthController').health);

// Live news needs no database, so it is served before the DB-connect middleware.
app.get('/api/news', require('./controllers/newsController').listNews);

// Make sure the DB is connected before any route runs. On Vercel, startServer() never
// runs (api/index.js only require()s this file), so this is the only place a connection
// is opened. connectDB() returns immediately once connected.
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Mount Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/farms', require('./routes/farmRoutes'));
app.use('/api/plots', require('./routes/plotRoutes'));
app.use('/api/sensors', require('./routes/sensorRoutes'));
app.use('/api/irrigation', require('./routes/irrigationRoutes'));
app.use('/api/recommendations', require('./routes/recommendationRoutes'));
app.use('/api/weather', require('./routes/weatherRoutes'));
app.use('/api/alerts', require('./routes/alertRoutes'));
app.use('/api/assistant', require('./routes/assistantRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/stats', require('./routes/statsRoutes'));

// Central Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start Server after connecting to Database
const startServer = async () => {
  try {
    await connectDB();
    
    // Start background IoT sensor simulator pulse (only in standalone mode)
    if (!process.env.VERCEL) {
      startSensorSimulator(60000);
    }

    const server = app.listen(PORT, () => {
      console.log(`====================================================`);
      console.log(`🌱 SmartSugar Backend Server running on port ${PORT}`);
      console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 Base URL: http://localhost:${PORT}`);
      console.log(`====================================================`);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err) => {
      console.error(`[Unhandled Rejection] ${err.message}`);
    });
  } catch (err) {
    console.error('[Server Startup Error]', err.message);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
