import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Crown,
  Gamepad2,
  ScrollText,
  Shield,
  Trophy,
  VenetianMask,
  TrendingUp,
} from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Loader from '../components/common/Loader';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import PlayerAvatar from '../components/players/PlayerAvatar';
import RoleBadge from '../components/game/RoleBadge';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/userService';
import { statsService } from '../services/statsService';
import { formatDateTime, formatRelativeTime, getErrorMessage } from '../utils/formatters';
import { notify } from '../components/common/Toast';

export default function Profile() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const targetId = id || me?.id;

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!targetId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        if (!id || id === me?.id) {
          const res = await statsService.getMyStats();
          if (!cancelled) setProfileData(res.data);
        } else {
          const res = await userService.getProfile(targetId);
          if (!cancelled) setProfileData(res.data);
        }
      } catch (err) {
        if (!cancelled) notify.error(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [targetId, id, me?.id]);

  if (loading) {
    return <Loader message="Loading player profile..." />;
  }

  const player = profileData?.user;
  if (!player) {
    return (
      <PageContainer title="Profile">
        <EmptyState
          icon={Trophy}
          title="Player not found"
          description="This profile does not exist."
        />
      </PageContainer>
    );
  }

  const s = player.stats || {};
  const recentGames = profileData?.recentGames || [];
  const winPct = s.winPercentage ?? player.winPercentage ?? 0;

  return (
    <PageContainer title="Player Profile">
      {/* Header Card */}
      <div className="glass-panel p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <PlayerAvatar
            username={player.username}
            color={player.avatarColor}
            isOnline={player.isOnline}
            size="xl"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
                {player.username}
              </h2>
              {profileData?.rank && (
                <Badge variant="gold" icon={Crown}>
                  Rank #{profileData.rank}
                </Badge>
              )}
            </div>
            <p className="font-mono text-xs text-muted mt-1">
              Unique ID: <span className="text-text/90">{player.userCode}</span>
            </p>
            <p className="text-xs text-muted mt-1">
              Joined {formatDateTime(player.createdAt)}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs uppercase tracking-wider text-muted">Total Score</p>
          <p className="font-mono text-4xl font-extrabold text-gold">
            {s.totalPoints || 0}
          </p>
          <p className="text-xs text-muted">points</p>
        </div>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-panel p-5">
          <p className="text-xs text-muted uppercase tracking-wider">Games</p>
          <p className="font-mono text-2xl font-bold text-text mt-1">
            {s.totalGames || 0}
          </p>
        </div>
        <div className="glass-panel p-5">
          <p className="text-xs text-muted uppercase tracking-wider">Wins</p>
          <p className="font-mono text-2xl font-bold text-emerald-400 mt-1">
            {s.totalWins || 0}
          </p>
        </div>
        <div className="glass-panel p-5">
          <p className="text-xs text-muted uppercase tracking-wider">Losses</p>
          <p className="font-mono text-2xl font-bold text-red-400 mt-1">
            {s.totalLosses || 0}
          </p>
        </div>
        <div className="glass-panel p-5">
          <p className="text-xs text-muted uppercase tracking-wider flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-primary" /> Win Rate
          </p>
          <p className="font-mono text-2xl font-bold text-text mt-1">
            {winPct}%
          </p>
        </div>
      </div>

      {/* Role Distribution */}
      <div className="glass-panel p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-text">
          Role Distribution
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-gold/10 border border-gold/30 p-4 flex items-center gap-3">
            <Crown className="w-6 h-6 text-gold" />
            <div>
              <p className="text-xs text-gold font-semibold">Raja</p>
              <p className="font-mono text-xl font-bold text-text">
                {s.timesRaja || 0}
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-primary/10 border border-primary/30 p-4 flex items-center gap-3">
            <ScrollText className="w-6 h-6 text-[#B7A5FF]" />
            <div>
              <p className="text-xs text-[#B7A5FF] font-semibold">Mantri</p>
              <p className="font-mono text-xl font-bold text-text">
                {s.timesMantri || 0}
                <span className="text-[11px] font-normal text-muted ml-1.5">
                  ({s.correctGuesses || 0} ok)
                </span>
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-secondary/10 border border-secondary/30 p-4 flex items-center gap-3">
            <Shield className="w-6 h-6 text-secondary" />
            <div>
              <p className="text-xs text-secondary font-semibold">Sipahi</p>
              <p className="font-mono text-xl font-bold text-text">
                {s.timesSipahi || 0}
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-danger/10 border border-danger/30 p-4 flex items-center gap-3">
            <VenetianMask className="w-6 h-6 text-red-400" />
            <div>
              <p className="text-xs text-red-400 font-semibold">Chor</p>
              <p className="font-mono text-xl font-bold text-text">
                {s.timesChor || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Games */}
      <div className="glass-panel p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-text flex items-center gap-2">
          <Gamepad2 className="w-5 h-5 text-secondary" />
          Recent Matches
        </h3>
        {recentGames.length === 0 ? (
          <EmptyState
            icon={Gamepad2}
            title="No matches recorded"
            description="Completed games will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {recentGames.map((g) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06]"
              >
                <div className="flex items-center gap-3">
                  <RoleBadge role={g.myRole} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-text">
                      Room <span className="font-mono text-gold">{g.roomCode}</span> • Round {g.roundNumber}
                    </p>
                    <p className="text-xs text-muted">
                      Chor: {g.actualChorUsername} • {formatRelativeTime(g.completedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={g.myWon ? 'success' : 'danger'}>
                    {g.myWon ? 'WIN' : 'LOSE'}
                  </Badge>
                  <span className="font-mono font-bold text-gold text-sm">
                    +{g.myPoints}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
