const mongoose = require('mongoose');

const plotSchema = new mongoose.Schema(
  {
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farm',
      required: true
    },
    plotName: {
      type: String,
      required: [true, 'Please provide a plot name or ID (e.g. Plot A-101)'],
      trim: true
    },
    area: {
      type: Number,
      required: [true, 'Please specify plot area in acres'],
      min: [0.1, 'Plot area must be positive']
    },
    crop: {
      type: String,
      default: 'Sugarcane'
    },
    cropVariety: {
      type: String,
      enum: ['Co 86032 (Nira)', 'Co 0238 (Karan 4)', 'CoM 0265 (Phule 265)', 'Co 8021', 'Co 92005', 'VSI 434'],
      default: 'Co 86032 (Nira)'
    },
    cropStage: {
      type: String,
      enum: ['Germination (0-35d)', 'Tillering (35-100d)', 'Grand Growth (100-270d)', 'Maturation (270-360d)'],
      default: 'Grand Growth (100-270d)'
    },
    latitude: {
      type: Number,
      required: true,
      default: 18.5204
    },
    longitude: {
      type: Number,
      required: true,
      default: 73.8567
    },
    boundary: {
      type: [[Number]], // Array of [lat, lng] pairs for polygon rendering
      default: []
    },
    soilType: {
      type: String,
      default: 'Black Soil (Clay Loam)'
    },
    plantingDate: {
      type: Date,
      default: () => new Date(Date.now() - 120 * 24 * 60 * 60 * 1000)
    },
    status: {
      type: String,
      enum: ['Healthy', 'Irrigation Required', 'Water Stress', 'Recently Irrigated'],
      default: 'Healthy'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plot', plotSchema);
