import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Crown,
  Gamepad2,
  History,
  LogIn,
  Plus,
  Search,
  Trophy,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import PlayerAvatar from '../components/players/PlayerAvatar';
import PlayerList from '../components/players/PlayerList';
import InvitationCard from '../components/lobby/InvitationCard';
import RoomCard from '../components/lobby/RoomCard';
import RoleBadge from '../components/game/RoleBadge';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import { userService } from '../services/userService';
import { statsService } from '../services/statsService';
import { invitationService } from '../services/invitationService';
import { notify } from '../components/common/Toast';
import { formatRelativeTime, getErrorMessage } from '../utils/formatters';
import { gamePath, lobbyPath, resultPath, ROUTES } from '../constants/routes';

export default function Home() {
  const { user } = useAuth();
  const {
    currentRoom,
    setCurrentRoom,
    incomingInvitations,
    setIncomingInvitations,
    onlineVersion,
  } = useGame();
  const navigate = useNavigate();

  const [onlinePlayers, setOnlinePlayers] = useState([]);
  const [recentGames, setRecentGames] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingOnline, setLoadingOnline] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [inviteBusyId, setInviteBusyId] = useState(null);

  const fetchOnline = useCallback(async () => {
    try {
      const res = await userService.getOnlineUsers();
      setOnlinePlayers(res.data.users || []);
    } catch {
      // ignore transient error
    } finally {
      setLoadingOnline(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await statsService.getMyStats();
      setStats(res.data);
      setRecentGames(res.data.recentGames || []);
    } catch {
      // ignore transient error
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    fetchOnline();
  }, [fetchOnline, onlineVersion]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleResumeRoom = (room) => {
    if (room.phase === 'RESULT') navigate(resultPath(room.id));
    else if (room.phase === 'PARCHI_SELECTION' || room.phase === 'GUESSING') {
      navigate(gamePath(room.id));
    } else navigate(lobbyPath(room.id));
  };

  const handleRespondInvite = async (invitation, action) => {
    setInviteBusyId(invitation.id);
    try {
      const res = await invitationService.respondInvitation(invitation.id, action);
      setIncomingInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
      if (action === 'accept' && res.data.room) {
        setCurrentRoom(res.data.room);
        notify.success(`Joined room ${res.data.room.roomCode}!`);
        navigate(lobbyPath(res.data.room.id));
      } else {
        notify.info('Invitation declined.');
      }
    } catch (err) {
      notify.error(getErrorMessage(err));
      setIncomingInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
    } finally {
      setInviteBusyId(null);
    }
  };

  const statSummary = stats?.stats || user?.stats || {};
  const winPct = statSummary.winPercentage ?? user?.winPercentage ?? 0;

  return (
    <PageContainer>
      {/* Hero Banner */}
      <div className="glass-panel p-6 sm:p-8 relative overflow-hidden border-primary/25">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <PlayerAvatar
              username={user?.username}
              color={user?.avatarColor}
              isOnline
              size="xl"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="gold" icon={Crown}>
                  {stats?.rank ? `Rank #${stats.rank}` : 'Royal Player'}
                </Badge>
                <span className="font-mono text-xs text-muted">
                  ID: {user?.userCode}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-text mt-2">
                Welcome back, <span className="text-gold">{user?.username}</span>
              </h1>
              <p className="text-sm text-muted mt-0.5">
                Create a 4-player court or join friends using a room code.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to={ROUTES.CREATE_ROOM}>
              <Button variant="gold" size="lg" icon={Plus}>
                Create Room
              </Button>
            </Link>
            <Link to={ROUTES.JOIN_ROOM}>
              <Button variant="outline" size="lg" icon={LogIn}>
                Join Room
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Active room resume banner */}
      {currentRoom && (
        <RoomCard room={currentRoom} onResume={handleResumeRoom} />
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Points</span>
            <Trophy className="w-4 h-4 text-gold" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-gold">
            {statSummary.totalPoints || 0}
          </p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Games Played</span>
            <Gamepad2 className="w-4 h-4 text-secondary" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-text">
            {statSummary.totalGames || 0}
          </p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Wins / Losses</span>
            <XCircle className="w-4 h-4 text-success" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-text">
            <span className="text-emerald-400">{statSummary.totalWins || 0}</span>
            <span className="text-muted mx-1">/</span>
            <span className="text-red-400">{statSummary.totalLosses || 0}</span>
          </p>
        </div>

        <div className="glass-panel p-5">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Win Rate</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-text">
            {winPct}%
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Incoming Invitations */}
        <div className="glass-panel p-5 lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-text flex items-center gap-2">
              <Bell className="w-4 h-4 text-gold" />
              Invitations
            </h2>
            {incomingInvitations.length > 0 && (
              <Badge variant="gold">{incomingInvitations.length}</Badge>
            )}
          </div>

          {incomingInvitations.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No active invites"
              description="Invitations expire after 30 seconds. Create a room to invite friends!"
            />
          ) : (
            <div className="space-y-3">
              {incomingInvitations.map((inv) => (
                <InvitationCard
                  key={inv.id}
                  invitation={inv}
                  loadingId={inviteBusyId}
                  onAccept={(i) => handleRespondInvite(i, 'accept')}
                  onReject={(i) => handleRespondInvite(i, 'reject')}
                />
              ))}
            </div>
          )}
        </div>

        {/* Online Players */}
        <div className="glass-panel p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-text flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              Online Players
              <Badge variant="success" className="ml-1">
                {onlinePlayers.length}
              </Badge>
            </h2>
            <Link to={ROUTES.SEARCH}>
              <Button variant="ghost" size="sm" icon={Search}>
                Search All
              </Button>
            </Link>
          </div>

          {loadingOnline ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : (
            <PlayerList
              players={onlinePlayers.slice(0, 6)}
              emptyTitle="No other players online right now"
              emptyDescription="Open another browser session or invite your friends to sign in."
              renderAction={(p) => (
                <Link to={`/profile/${p.id}`}>
                  <Button variant="ghost" size="sm">
                    Profile
                  </Button>
                </Link>
              )}
            />
          )}
        </div>
      </div>

      {/* Recent Games */}
      <div className="glass-panel p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-text flex items-center gap-2">
            <History className="w-4 h-4 text-secondary" />
            Recent Games
          </h2>
          <Link to={ROUTES.HISTORY}>
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </Link>
        </div>

        {loadingStats ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : recentGames.length === 0 ? (
          <EmptyState
            icon={Gamepad2}
            title="No completed games yet"
            description="Finish your first 4-player round to see your match history and points here."
            action={
              <Link to={ROUTES.CREATE_ROOM}>
                <Button variant="primary" size="sm" icon={Plus}>
                  Start First Room
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-left text-xs text-muted uppercase tracking-wider">
                  <th className="py-3 pr-4">Room</th>
                  <th className="py-3 pr-4">Your Role</th>
                  <th className="py-3 pr-4">Actual Chor</th>
                  <th className="py-3 pr-4">Result</th>
                  <th className="py-3 pr-4 text-right">Points</th>
                  <th className="py-3 text-right">Played</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recentGames.map((game) => (
                  <tr key={game.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4">
                      <span className="font-mono text-gold text-xs font-semibold">
                        {game.roomCode}
                      </span>
                      <span className="text-muted text-xs ml-2">
                        R{game.roundNumber}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <RoleBadge role={game.myRole} size="sm" />
                    </td>
                    <td className="py-3 pr-4 text-text/90">
                      {game.actualChorUsername}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={game.myWon ? 'success' : 'danger'}>
                        {game.myWon ? 'WIN' : 'LOSE'}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-bold text-gold">
                      +{game.myPoints}
                    </td>
                    <td className="py-3 text-right text-xs text-muted">
                      {formatRelativeTime(game.completedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
