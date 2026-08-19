const ChatMessage = require('../models/ChatMessage');
const Plot = require('../models/Plot');
const Farm = require('../models/Farm');
const Sensor = require('../models/Sensor');
const Weather = require('../models/Weather');
const { getAssistantResponse } = require('../services/assistantService');

// @desc    Send message to AI assistant
// @route   POST /api/assistant/chat
// @access  Private
exports.chatWithAssistant = async (req, res, next) => {
  try {
    const { message, language = 'en', plotId } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }

    // 1. Resolve relevant plot
    let selectedPlot = null;
    if (plotId) {
      selectedPlot = await Plot.findById(plotId);
    } else {
      // Pick farmer's first plot if available
      const userFarms = await Farm.find({ farmerId: req.user.id }).select('_id');
      const farmIds = userFarms.map(f => f._id);
      selectedPlot = await Plot.findOne({ farmId: { $in: farmIds } });
    }

    // 2. Fetch latest moisture
    let latestMoisture = 34;
    if (selectedPlot) {
      const sensorDoc = await Sensor.findOne({
        plotId: selectedPlot._id,
        sensorType: 'Soil Moisture'
      }).sort({ timestamp: -1 });
      if (sensorDoc) latestMoisture = sensorDoc.value;
    }

    // 3. Fetch latest weather
    const weatherDoc = await Weather.findOne({}).sort({ date: -1 });
    const weather = weatherDoc ? weatherDoc.toObject() : { temperature: 30, humidity: 62, rainProbability: 15 };

    // 4. Generate assistant response
    const responseText = await getAssistantResponse({
      message,
      language: language || req.user.preferredLanguage || 'en',
      user: req.user,
      plot: selectedPlot,
      latestMoisture,
      weather
    });

    // 5. Store in Chat History
    const chat = await ChatMessage.create({
      userId: req.user.id,
      plotId: selectedPlot ? selectedPlot._id : null,
      message,
      response: responseText,
      language: language || 'en',
      timestamp: new Date()
    });

    res.status(200).json({
      success: true,
      data: chat
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get chat history
// @route   GET /api/assistant/history
// @access  Private
exports.getChatHistory = async (req, res, next) => {
  try {
    const chats = await ChatMessage.find({ userId: req.user.id })
      .populate('plotId', 'plotName')
      .sort({ timestamp: 1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: chats.length,
      data: chats
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Clear chat history
// @route   DELETE /api/assistant/clear
// @access  Private
exports.clearChatHistory = async (req, res, next) => {
  try {
    await ChatMessage.deleteMany({ userId: req.user.id });
    res.status(200).json({
      success: true,
      message: 'Chat history cleared'
    });
  } catch (err) {
    next(err);
  }
};
