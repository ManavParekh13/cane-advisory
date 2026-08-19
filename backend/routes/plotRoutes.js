const express = require('express');
const router = express.Router();
const {
  getPlots,
  getPlot,
  createPlot,
  updatePlot,
  deletePlot
} = require('../controllers/plotController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(getPlots)
  .post(createPlot);

router.route('/:id')
  .get(getPlot)
  .put(updatePlot)
  .delete(deletePlot);

module.exports = router;
