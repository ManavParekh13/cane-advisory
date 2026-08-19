const mongoose = require('mongoose');

const farmSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    farmName: {
      type: String,
      required: [true, 'Please provide a farm name'],
      trim: true
    },
    location: {
      type: String,
      required: [true, 'Please provide farm location'],
      trim: true
    },
    totalArea: {
      type: Number,
      required: [true, 'Please specify total area in acres'],
      min: [0.1, 'Total area must be greater than 0']
    },
    soilType: {
      type: String,
      enum: ['Black Soil (Clay Loam)', 'Alluvial Soil', 'Red Loam', 'Sandy Loam', 'Clay', 'Loamy'],
      default: 'Black Soil (Clay Loam)'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Farm', farmSchema);
