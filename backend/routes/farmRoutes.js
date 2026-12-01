const express = require('express');
const router = express.Router();
const {
  getFarms,
  getFarm,
  createFarm,
  updateFarm,
  deleteFarm
} = require('../controllers/farmController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validate');
const schemas = require('../validation/schemas');

router.use(protect);

router.route('/')
  .get(getFarms)
  .post(validateBody(schemas.createFarm), createFarm);

router.route('/:id')
  .get(getFarm)
  .put(validateBody(schemas.updateFarm), updateFarm)
  .delete(deleteFarm);

module.exports = router;
