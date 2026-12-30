import { Link } from 'react-router-dom';
import { Bell, LogOut, Menu, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useGame } from '../../context/GameContext';
import PlayerAvatar from '../players/PlayerAvatar';
import { ROUTES } from '../../constants/routes';

export default function Navbar({ onMenuToggle, onOpenInvites }) {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const { incomingInvitations } = useGame();

  const inviteCount = incomingInvitations.length;

  return (
    <header className="sticky top-0 z-30 h-16 bg-background/75 backdrop-blur-xl border-b border-white/[0.07] px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-text lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
            connected
              ? 'bg-success/10 text-emerald-400 border-success/30'
              : 'bg-danger/10 text-red-400 border-danger/30'
          }`}
        >
          {connected ? (
            <Wifi className="w-3.5 h-3.5" />
          ) : (
            <WifiOff className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">
            {connected ? 'Live Connected' : 'Reconnecting...'}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenInvites}
          aria-label="View game invitations"
          className="relative p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-text transition-colors"
        >
          <Bell className="w-4 h-4" />
          {inviteCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-[#090B16] text-[10px] font-extrabold flex items-center justify-center shadow-gold">
              {inviteCount}
            </span>
          )}
        </button>

        <Link
          to={ROUTES.PROFILE}
          className="flex items-center gap-2.5 px-2 py-1 rounded-xl hover:bg-white/[0.05] transition-colors"
        >
          <PlayerAvatar
            username={user?.username}
            color={user?.avatarColor}
            isOnline={connected}
            size="sm"
          />
          <div className="hidden sm:block text-left leading-tight">
            <p className="text-sm font-semibold text-text">{user?.username}</p>
            <p className="text-[11px] text-gold font-mono">
              {user?.stats?.totalPoints || 0} pts
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={logout}
          title="Logout"
          aria-label="Logout"
          className="p-2.5 rounded-xl bg-danger/10 hover:bg-danger/20 border border-danger/25 text-red-300 transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
