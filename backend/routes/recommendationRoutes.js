const express = require('express');
const router = express.Router();
const {
  getRecommendations,
  getRecommendationsByPlot,
  generateRecommendation,
  acceptRecommendation,
  rejectRecommendation
} = require('../controllers/recommendationController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validate');
const schemas = require('../validation/schemas');

router.use(protect);

router.get('/', getRecommendations);
router.post('/generate', validateBody(schemas.generateRecommendation), generateRecommendation);
router.get('/:plotId', getRecommendationsByPlot);
router.put('/:id/accept', acceptRecommendation);
router.put('/:id/reject', rejectRecommendation);

module.exports = router;
