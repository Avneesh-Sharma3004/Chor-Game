const express = require('express');
const statsController = require('../controllers/statsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/stats/me', statsController.getMyStats);
router.get('/leaderboard', statsController.getLeaderboard);
router.get('/history', statsController.getHistory);

module.exports = router;
