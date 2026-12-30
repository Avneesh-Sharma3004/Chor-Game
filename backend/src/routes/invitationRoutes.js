const express = require('express');
const { body } = require('express-validator');
const invitationController = require('../controllers/invitationController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { invitationLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', invitationController.getInvitations);

router.post(
  '/',
  invitationLimiter,
  [
    body().custom((_, { req }) => {
      if (!req.body.roomId && !req.body.roomCode) {
        throw new Error('Room ID or room code is required.');
      }
      if (!req.body.recipientId && !req.body.recipientUsername) {
        throw new Error('Recipient ID or username is required.');
      }
      return true;
    }),
  ],
  validate,
  invitationController.sendInvitation
);

router.patch(
  '/:id/respond',
  [
    body('action')
      .trim()
      .isIn(['accept', 'reject', 'ACCEPT', 'REJECT'])
      .withMessage('Action must be "accept" or "reject".'),
  ],
  validate,
  invitationController.respondInvitation
);

module.exports = router;
