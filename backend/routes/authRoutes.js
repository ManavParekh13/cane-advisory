const express = require('express');
const router = express.Router();
const { register, login, getMe, logout } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validate');
const schemas = require('../validation/schemas');

router.post('/register', validateBody(schemas.register), register);
router.post('/login', validateBody(schemas.login), login);
router.get('/me', protect, getMe);
router.post('/logout', logout);

module.exports = router;
