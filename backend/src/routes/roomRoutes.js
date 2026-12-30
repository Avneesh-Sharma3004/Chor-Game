const express = require('express');
const { body } = require('express-validator');
const roomController = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my/active', roomController.getMyActiveRoom);

router.post(
  '/',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ max: 40 })
      .withMessage('Room name cannot exceed 40 characters.'),
  ],
  validate,
  roomController.createRoom
);

router.post(
  '/join',
  [
    body('roomCode')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Room code cannot be empty.'),
    body('roomId')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Room ID cannot be empty.'),
    body().custom((_, { req }) => {
      if (!req.body.roomCode && !req.body.roomId) {
        throw new Error('Room code or room ID is required.');
      }
      return true;
    }),
  ],
  validate,
  roomController.joinRoom
);

router.get('/:roomId', roomController.getRoom);
router.post('/:roomId/leave', roomController.leaveRoom);
router.post('/:roomId/cancel', roomController.cancelRoom);
router.post('/:roomId/ready', roomController.toggleReady);

module.exports = router;
