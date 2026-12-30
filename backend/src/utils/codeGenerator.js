const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const generateRoomCode = (length = 6) => {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return code;
};

const generateUserCode = () => {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CS-${random}`;
};

const generateRoundKey = (roomCode, roundNumber) => {
  return `${roomCode}-R${roundNumber}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

module.exports = {
  generateRoomCode,
  generateUserCode,
  generateRoundKey,
};
