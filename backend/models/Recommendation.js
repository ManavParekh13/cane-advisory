const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema(
  {
    plotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plot',
      required: true
    },
    recommendationDate: {
      type: Date,
      default: Date.now
    },
    recommendedDate: {
      type: Date,
      required: true
    },
    recommendedTime: {
      type: String,
      default: '06:00 AM'
    },
    duration: {
      type: Number, // in hours
      required: true
    },
    waterRequirement: {
      type: Number, // in Liters
      required: true
    },
    soilMoisture: {
      type: Number, // snapshot %
      required: true
    },
    rainProbability: {
      type: Number, // snapshot %
      required: true
    },
    waterStressProbability: {
      type: Number, // %
      default: 15
    },
    yieldLossRisk: {
      type: String,
      enum: ['Very Low', 'Low', 'Moderate', 'High', 'Critical'],
      default: 'Low'
    },
    urgency: {
      type: String,
      enum: ['Immediate', 'High', 'Normal', 'Low', 'Not Required'],
      default: 'Normal'
    },
    actionTitle: {
      type: String,
      default: 'Irrigate tomorrow morning'
    },
    reason: {
      type: String,
      required: true
    },
    factors: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Completed'],
      default: 'Pending'
    },
    appliedIrrigationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Irrigation',
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('AIRecommendation', recommendationSchema);
