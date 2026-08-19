const mongoose = require('mongoose');

const weatherSchema = new mongoose.Schema(
  {
    location: {
      type: String,
      required: true,
      trim: true
    },
    date: {
      type: Date,
      required: true
    },
    temperature: {
      type: Number, // in °C
      required: true
    },
    humidity: {
      type: Number, // in %
      required: true
    },
    rainProbability: {
      type: Number, // in %
      required: true
    },
    rainfall: {
      type: Number, // in mm
      default: 0
    },
    windSpeed: {
      type: Number, // in km/h
      default: 12
    },
    condition: {
      type: String,
      enum: ['Sunny', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Heavy Rain', 'Thunderstorm', 'Clear'],
      default: 'Partly Cloudy'
    },
    evapotranspiration: {
      type: Number, // ET0 in mm/day
      default: 4.8
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Weather', weatherSchema);
