import { Crown, ScrollText, Shield, VenetianMask } from 'lucide-react';
import { ROLE_META } from '../constants/gameConstants';

export const getRoleMeta = (role) => {
  return ROLE_META[role] || null;
};

export const getRoleIcon = (role) => {
  switch (role) {
    case 'Raja':
      return Crown;
    case 'Mantri':
      return ScrollText;
    case 'Sipahi':
      return Shield;
    case 'Chor':
      return VenetianMask;
    default:
      return ScrollText;
  }
};
