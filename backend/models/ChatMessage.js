const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    plotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plot',
      default: null
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    response: {
      type: String,
      required: true,
      trim: true
    },
    language: {
      type: String,
      enum: ['en', 'hi', 'mr', 'kn'],
      default: 'en'
    },
    // Who wrote the answer: Gemini, or the keyword rule-based assistant.
    source: {
      type: String,
      enum: ['gemini', 'rule-based'],
      default: 'rule-based'
    },
    fallbackReason: {
      type: String,
      default: null
    },
    model: {
      type: String,
      default: null
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
