const express = require('express');
const router = express.Router();
const {
  chatWithAssistant,
  getChatHistory,
  clearChatHistory
} = require('../controllers/assistantController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validate');
const schemas = require('../validation/schemas');

router.use(protect);

router.post('/chat', validateBody(schemas.chat), chatWithAssistant);
router.get('/history', getChatHistory);
router.delete('/clear', clearChatHistory);

module.exports = router;
