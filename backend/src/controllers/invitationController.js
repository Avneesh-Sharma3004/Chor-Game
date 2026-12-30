const invitationService = require('../services/invitationService');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const sendInvitation = asyncHandler(async (req, res) => {
  const invitation = await invitationService.sendInvitation(req.user, {
    roomId: req.body.roomId,
    roomCode: req.body.roomCode,
    recipientId: req.body.recipientId,
    recipientUsername: req.body.recipientUsername,
  });
  return sendSuccess(res, 201, 'Invitation sent successfully.', { invitation });
});

const getInvitations = asyncHandler(async (req, res) => {
  const invitations = await invitationService.getInvitationsForUser(req.userId);
  return sendSuccess(res, 200, 'Invitations fetched.', invitations);
});

const respondInvitation = asyncHandler(async (req, res) => {
  const result = await invitationService.respondToInvitation(
    req.user,
    req.params.id,
    req.body.action
  );
  const message =
    String(req.body.action).toLowerCase() === 'accept'
      ? 'Invitation accepted.'
      : 'Invitation rejected.';
  return sendSuccess(res, 200, message, result);
});

module.exports = { sendInvitation, getInvitations, respondInvitation };
