const express = require('express');
const router = express.Router();
const {
  chatWithAssistant,
  getChatHistory,
  clearChatHistory
} = require('../controllers/assistantController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/chat', chatWithAssistant);
router.get('/history', getChatHistory);
router.delete('/clear', clearChatHistory);

module.exports = router;
