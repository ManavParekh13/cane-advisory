const Sensor = require('../models/Sensor');
const Plot = require('../models/Plot');
const { simulateNewReadings } = require('../services/sensorSimulator');
const { loadAccessiblePlot } = require('../utils/ownership');

// @desc    Add sensor reading
// @route   POST /api/sensors
// @access  Private
exports.createSensorReading = async (req, res, next) => {
  try {
    const { plotId, sensorType, value, unit, batteryLevel } = req.body;
    if (!(await loadAccessiblePlot(req, res, plotId))) return;

    const sensor = await Sensor.create({
      plotId,
      sensorType,
      value,
      unit: unit || '%',
      batteryLevel: batteryLevel || 95,
      timestamp: new Date()
    });

    res.status(201).json({
      success: true,
      data: sensor
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get sensors for a plot
// @route   GET /api/sensors/:plotId
// @access  Private
exports.getSensorsByPlot = async (req, res, next) => {
  try {
    if (!(await loadAccessiblePlot(req, res, req.params.plotId))) return;
    const sensors = await Sensor.find({ plotId: req.params.plotId })
      .sort({ timestamp: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: sensors.length,
      data: sensors
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get latest sensor telemetry for a plot
// @route   GET /api/sensors/:plotId/latest
// @access  Private
exports.getLatestSensors = async (req, res, next) => {
  try {
    if (!(await loadAccessiblePlot(req, res, req.params.plotId))) return;
    const sensorTypes = ['Soil Moisture', 'Temperature', 'Humidity', 'Soil Temperature'];
    const latest = {};

    for (const st of sensorTypes) {
      const reading = await Sensor.findOne({
        plotId: req.params.plotId,
        sensorType: st
      }).sort({ timestamp: -1 });

      if (reading) {
        latest[st] = {
          value: reading.value,
          unit: reading.unit,
          timestamp: reading.timestamp,
          batteryLevel: reading.batteryLevel,
          status: reading.status
        };
      } else {
        // Fallbacks
        const defaults = {
          'Soil Moisture': { value: 34, unit: '%' },
          'Temperature': { value: 29.5, unit: '°C' },
          'Humidity': { value: 65, unit: '%' },
          'Soil Temperature': { value: 24, unit: '°C' }
        };
        latest[st] = {
          ...defaults[st],
          timestamp: new Date(),
          batteryLevel: 95,
          status: 'Active'
        };
      }
    }

    res.status(200).json({
      success: true,
      data: latest
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get sensor historical trend for chart visualization
// @route   GET /api/sensors/:plotId/history
// @access  Private
exports.getSensorHistory = async (req, res, next) => {
  try {
    const { plotId } = req.params;
    const { range = '7d' } = req.query;
    if (!(await loadAccessiblePlot(req, res, plotId))) return;

    let days = 7;
    if (range === '24h') days = 1;
    if (range === '30d') days = 30;

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const readings = await Sensor.find({
      plotId,
      timestamp: { $gte: startDate }
    }).sort({ timestamp: 1 });

    // Group readings into time buckets for clean charting
    const chartMap = {};

    readings.forEach((r) => {
      const timeKey = days === 1
        ? new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : new Date(r.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });

      if (!chartMap[timeKey]) {
        chartMap[timeKey] = { time: timeKey, timestamp: r.timestamp };
      }

      if (r.sensorType === 'Soil Moisture') chartMap[timeKey].soilMoisture = r.value;
      if (r.sensorType === 'Temperature') chartMap[timeKey].temperature = r.value;
      if (r.sensorType === 'Humidity') chartMap[timeKey].humidity = r.value;
      if (r.sensorType === 'Soil Temperature') chartMap[timeKey].soilTemp = r.value;
    });

    const chartData = Object.values(chartMap).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    res.status(200).json({
      success: true,
      data: chartData
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Manually trigger instant sensor simulation update (for demo presentation)
// @route   POST /api/sensors/simulate/trigger
// @access  Private
exports.triggerSimulation = async (req, res, next) => {
  try {
    await simulateNewReadings();
    res.status(200).json({
      success: true,
      message: 'Fresh simulated IoT telemetry generated for all plots'
    });
  } catch (err) {
    next(err);
  }
};
