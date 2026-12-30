export const ROLES = {
  RAJA: 'Raja',
  MANTRI: 'Mantri',
  SIPAHI: 'Sipahi',
  CHOR: 'Chor',
};

export const ROLE_META = {
  Raja: {
    label: 'Raja',
    subtitle: 'The Sovereign King',
    points: 100,
    color: '#F5C451',
    badgeClass: 'bg-gold/15 text-gold border-gold/40',
    cardBorder: 'border-gold/50',
    cardBg: 'from-[#2A220F] via-[#1C1A24] to-[#121526]',
    glow: 'shadow-gold',
    description: 'Commands the royal court and always earns 100 points.',
  },
  Mantri: {
    label: 'Mantri',
    subtitle: 'The Wise Minister',
    points: 80,
    color: '#7C5CFC',
    badgeClass: 'bg-primary/15 text-[#B4A0FF] border-primary/40',
    cardBorder: 'border-primary/50',
    cardBg: 'from-[#221A3D] via-[#181A30] to-[#111526]',
    glow: 'shadow-primary',
    description: 'Must identify the Chor to earn 80 points. Wrong guess scores 0.',
  },
  Sipahi: {
    label: 'Sipahi',
    subtitle: 'The Royal Guard',
    points: 50,
    color: '#00C2FF',
    badgeClass: 'bg-secondary/15 text-secondary border-secondary/40',
    cardBorder: 'border-secondary/50',
    cardBg: 'from-[#0E2638] via-[#141C30] to-[#101524]',
    glow: 'shadow-cyan',
    description: 'Guards the palace faithfully and earns 50 points.',
  },
  Chor: {
    label: 'Chor',
    subtitle: 'The Elusive Thief',
    points: 0,
    color: '#EF4444',
    badgeClass: 'bg-danger/15 text-red-400 border-danger/40',
    cardBorder: 'border-danger/50',
    cardBg: 'from-[#33131A] via-[#1E1624] to-[#121424]',
    glow: 'shadow-[0_0_28px_rgba(239,68,68,0.28)]',
    description: 'Hides in plain sight! If Mantri guesses wrong, Chor wins the round.',
  },
};

export const ROOM_STATUS = {
  WAITING: 'WAITING',
  IN_GAME: 'IN_GAME',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED',
};

export const GAME_PHASE = {
  LOBBY: 'LOBBY',
  PARCHI_SELECTION: 'PARCHI_SELECTION',
  GUESSING: 'GUESSING',
  RESULT: 'RESULT',
};

export const POSITION_LABELS = {
  0: 'Host',
  1: 'Player 2',
  2: 'Player 3',
  3: 'Starter (#3 Invite)',
};
