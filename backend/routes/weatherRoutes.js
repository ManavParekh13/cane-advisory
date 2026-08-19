const express = require('express');
const router = express.Router();
const { getWeather, getWeatherByLocation } = require('../controllers/weatherController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getWeather);
router.get('/:location', getWeatherByLocation);

module.exports = router;
