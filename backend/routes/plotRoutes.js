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
const { validateBody } = require('../middleware/validate');
const schemas = require('../validation/schemas');

router.use(protect);

router.route('/')
  .get(getPlots)
  .post(validateBody(schemas.createPlot), createPlot);

router.route('/:id')
  .get(getPlot)
  .put(validateBody(schemas.updatePlot), updatePlot)
  .delete(deletePlot);

module.exports = router;
