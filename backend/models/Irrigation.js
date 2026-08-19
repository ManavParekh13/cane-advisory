const mongoose = require('mongoose');

const irrigationSchema = new mongoose.Schema(
  {
    plotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plot',
      required: true
    },
    scheduledDate: {
      type: Date,
      required: true
    },
    startTime: {
      type: String,
      default: '06:00 AM'
    },
    duration: {
      type: Number, // in hours
      required: true,
      min: 0.25
    },
    waterQuantity: {
      type: Number, // in Liters
      required: true
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled', 'Pending', 'In Progress'],
      default: 'Scheduled'
    },
    source: {
      type: String,
      enum: ['AI Recommendation', 'Manual Schedule', 'Agronomist Advisory', 'Automated Trigger'],
      default: 'AI Recommendation'
    },
    recommendationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIRecommendation',
      default: null
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Irrigation', irrigationSchema);
