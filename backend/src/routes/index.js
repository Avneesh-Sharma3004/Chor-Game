const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const roomRoutes = require('./roomRoutes');
const invitationRoutes = require('./invitationRoutes');
const gameRoutes = require('./gameRoutes');
const statsRoutes = require('./statsRoutes');

const router = express.Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/rooms', roomRoutes);
router.use('/invitations', invitationRoutes);
router.use('/games', gameRoutes);
router.use('/', statsRoutes);

module.exports = router;
