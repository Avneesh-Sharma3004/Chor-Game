import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Modal from '../common/Modal';
import EmptyState from '../common/EmptyState';
import InvitationCard from '../lobby/InvitationCard';
import { Bell } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { invitationService } from '../../services/invitationService';
import { notify } from '../common/Toast';
import { getErrorMessage } from '../../utils/formatters';
import { lobbyPath } from '../../constants/routes';

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  const {
    incomingInvitations,
    setIncomingInvitations,
    setCurrentRoom,
  } = useGame();

  const handleRespond = async (invitation, action) => {
    setBusyId(invitation.id);
    try {
      const res = await invitationService.respondInvitation(invitation.id, action);
      setIncomingInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
      if (action === 'accept' && res.data.room) {
        setCurrentRoom(res.data.room);
        setInviteModalOpen(false);
        notify.success(`Joined room ${res.data.room.roomCode}!`);
        navigate(lobbyPath(res.data.room.id));
      } else {
        notify.info('Invitation declined.');
      }
    } catch (err) {
      notify.error(getErrorMessage(err));
      setIncomingInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-text">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          onMenuToggle={() => setSidebarOpen(true)}
          onOpenInvites={() => setInviteModalOpen(true)}
        />
        <main className="flex-1">{children}</main>
      </div>

      <Modal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        title="Game Invitations"
        subtitle="Invitations expire 30 seconds after being sent."
      >
        {incomingInvitations.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No pending invitations"
            description="When a friend invites you to a Chor-Sipahi room, it will pop up here in real time."
          />
        ) : (
          <div className="space-y-3">
            {incomingInvitations.map((inv) => (
              <InvitationCard
                key={inv.id}
                invitation={inv}
                loadingId={busyId}
                onAccept={(item) => handleRespond(item, 'accept')}
                onReject={(item) => handleRespond(item, 'reject')}
              />
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
