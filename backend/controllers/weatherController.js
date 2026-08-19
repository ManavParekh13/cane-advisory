const Weather = require('../models/Weather');

// Helper to generate dynamic 7-day forecast if records don't exist
const generateDynamicForecast = (location = 'Maharashtra, India') => {
  const conditions = ['Sunny', 'Partly Cloudy', 'Partly Cloudy', 'Light Rain', 'Clear', 'Partly Cloudy', 'Sunny'];
  const baseTemps = [31, 32, 30, 28, 29, 31, 33];
  const rainProbs = [10, 20, 35, 70, 25, 15, 10];
  const days = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      location,
      date: d,
      temperature: baseTemps[i],
      humidity: 55 + (i * 3) % 25,
      rainProbability: rainProbs[i],
      rainfall: rainProbs[i] > 50 ? 18.5 : (rainProbs[i] > 30 ? 4.2 : 0),
      windSpeed: 10 + (i * 2) % 10,
      condition: conditions[i],
      evapotranspiration: Number((4.5 + Math.random() * 1.5).toFixed(1))
    });
  }
  return days;
};

// @desc    Get weather & 7-day forecast
// @route   GET /api/weather
// @access  Private
exports.getWeather = async (req, res, next) => {
  try {
    const location = req.query.location || (req.user ? req.user.location : 'Maharashtra, India');
    
    // Look up recent records for this location
    let weatherRecords = await Weather.find({
      location: { $regex: new RegExp(location.split(',')[0], 'i') },
      date: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }).sort({ date: 1 }).limit(7);

    if (!weatherRecords || weatherRecords.length < 5) {
      weatherRecords = generateDynamicForecast(location);
    }

    const current = weatherRecords[0] || {
      location,
      date: new Date(),
      temperature: 30.5,
      humidity: 62,
      rainProbability: 20,
      rainfall: 0,
      windSpeed: 14,
      condition: 'Partly Cloudy',
      evapotranspiration: 5.1
    };

    res.status(200).json({
      success: true,
      data: {
        current,
        forecast: weatherRecords
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get weather for specific location
// @route   GET /api/weather/:location
// @access  Private
exports.getWeatherByLocation = async (req, res, next) => {
  try {
    const location = decodeURIComponent(req.params.location);
    const forecast = generateDynamicForecast(location);
    res.status(200).json({
      success: true,
      data: {
        current: forecast[0],
        forecast
      }
    });
  } catch (err) {
    next(err);
  }
};
