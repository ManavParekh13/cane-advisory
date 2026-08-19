const express = require('express');
const router = express.Router();
const {
  getIrrigations,
  getIrrigationByPlot,
  createIrrigation,
  updateIrrigation,
  deleteIrrigation
} = require('../controllers/irrigationController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .get(getIrrigations)
  .post(createIrrigation);

router.route('/:id')
  .put(updateIrrigation)
  .delete(deleteIrrigation);

router.get('/plot/:plotId', getIrrigationByPlot);

module.exports = router;
