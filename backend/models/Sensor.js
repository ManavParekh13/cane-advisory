const mongoose = require('mongoose');

const sensorSchema = new mongoose.Schema(
  {
    plotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plot',
      required: true,
      index: true
    },
    sensorType: {
      type: String,
      enum: ['Soil Moisture', 'Temperature', 'Humidity', 'Soil Temperature'],
      required: true
    },
    value: {
      type: Number,
      required: true
    },
    unit: {
      type: String,
      default: '%'
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    },
    batteryLevel: {
      type: Number,
      default: 95,
      min: 0,
      max: 100
    },
    status: {
      type: String,
      enum: ['Active', 'Low Battery', 'Calibrating', 'Offline'],
      default: 'Active'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sensor', sensorSchema);
