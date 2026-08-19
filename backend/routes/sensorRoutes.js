const express = require('express');
const router = express.Router();
const {
  createSensorReading,
  getSensorsByPlot,
  getLatestSensors,
  getSensorHistory,
  triggerSimulation
} = require('../controllers/sensorController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', createSensorReading);
router.post('/simulate/trigger', triggerSimulation);
router.get('/:plotId', getSensorsByPlot);
router.get('/:plotId/latest', getLatestSensors);
router.get('/:plotId/history', getSensorHistory);

module.exports = router;
