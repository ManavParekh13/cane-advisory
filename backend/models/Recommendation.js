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
    // Farmer-facing advisory written by the Generative AI layer (or its rule-based fallback).
    advisoryText: {
      type: String,
      default: ''
    },
    advisoryLanguage: {
      type: String,
      enum: ['en', 'hi', 'mr', 'kn'],
      default: 'en'
    },
    advisorySource: {
      type: String,
      enum: ['gemini', 'rule-based'],
      default: 'rule-based'
    },
    // Why Gemini was not used (e.g. 'timeout', 'api-error-429'); null for Gemini text.
    advisoryFallbackReason: {
      type: String,
      default: null
    },
    // Which Gemini model wrote the advisory (null for the rule-based fallback).
    advisoryModel: {
      type: String,
      default: null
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
