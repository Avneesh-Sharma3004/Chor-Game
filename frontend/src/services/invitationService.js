import api from './api';

export const invitationService = {
  sendInvitation: (payload) => api.post('/invitations', payload),
  getInvitations: () => api.get('/invitations'),
  respondInvitation: (id, action) =>
    api.patch(`/invitations/${id}/respond`, { action }),
};
