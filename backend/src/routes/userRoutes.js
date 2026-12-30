const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/search', userController.searchUsers);
router.get('/online', userController.getOnlineUsers);
router.get('/profile/:id', userController.getProfile);

module.exports = router;
