const roomService = require('../services/roomService');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const createRoom = asyncHandler(async (req, res) => {
  const { serialized } = await roomService.createRoom(req.user, {
    name: req.body.name,
  });
  return sendSuccess(res, 201, 'Room created successfully.', { room: serialized });
});

const joinRoom = asyncHandler(async (req, res) => {
  const roomIdentifier = req.body.roomCode || req.body.roomId;
  const { serialized } = await roomService.joinRoomByCode(
    req.user,
    roomIdentifier
  );
  return sendSuccess(res, 200, 'Joined room successfully.', { room: serialized });
});

const getRoom = asyncHandler(async (req, res) => {
  const { serialized } = await roomService.getRoomState(
    req.params.roomId,
    req.userId
  );
  return sendSuccess(res, 200, 'Room fetched.', { room: serialized });
});

const getMyActiveRoom = asyncHandler(async (req, res) => {
  const room = await roomService.getActiveRoomForUser(req.userId);
  return sendSuccess(res, 200, 'Active room fetched.', { room });
});

const leaveRoom = asyncHandler(async (req, res) => {
  const result = await roomService.leaveRoom(req.params.roomId, req.userId);
  return sendSuccess(res, 200, 'Left room successfully.', result);
});

const cancelRoom = asyncHandler(async (req, res) => {
  const room = await roomService.cancelRoom(
    req.params.roomId,
    req.userId,
    req.body.reason
  );
  return sendSuccess(res, 200, 'Room cancelled.', { room });
});

const toggleReady = asyncHandler(async (req, res) => {
  const room = await roomService.toggleReady(
    req.params.roomId,
    req.userId,
    req.body.isReady
  );
  return sendSuccess(res, 200, 'Ready status updated.', { room });
});

module.exports = {
  createRoom,
  joinRoom,
  getRoom,
  getMyActiveRoom,
  leaveRoom,
  cancelRoom,
  toggleReady,
};
