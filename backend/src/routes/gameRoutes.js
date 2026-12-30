const express = require('express');
const { body } = require('express-validator');
const gameController = require('../controllers/gameController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/:roomId/start', gameController.startGame);

router.post(
  '/:roomId/open-parchi',
  [
    body('parchiSlot')
      .optional({ nullable: true })
      .isInt({ min: 0, max: 3 })
      .withMessage('Parchi slot must be between 0 and 3.'),
  ],
  validate,
  gameController.openParchi
);

router.post(
  '/:roomId/guess',
  [
    body().custom((_, { req }) => {
      if (!req.body.targetUserId && !req.body.guessedUserId) {
        throw new Error('Please select a player to guess as Chor.');
      }
      return true;
    }),
  ],
  validate,
  gameController.submitGuess
);

router.get('/:roomId/result', gameController.getResult);
router.post('/:roomId/play-again', gameController.playAgain);

module.exports = router;
