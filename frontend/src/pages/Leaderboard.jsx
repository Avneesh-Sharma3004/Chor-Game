import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Trophy } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Loader from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import PlayerAvatar from '../components/players/PlayerAvatar';
import { statsService } from '../services/statsService';
import { useAuth } from '../context/AuthContext';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { playerProfilePath } from '../constants/routes';

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await statsService.getLeaderboard(50);
        if (!cancelled) setRows(res.data.leaderboard || []);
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
  }, []);

  if (loading) {
    return <Loader message="Loading global leaderboard..." />;
  }

  return (
    <PageContainer
      title="Leaderboard"
      subtitle="Top Chor-Sipahi strategists ranked by total points earned."
    >
      <div className="glass-panel p-5 overflow-x-auto">
        {rows.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Leaderboard is empty"
            description="Complete games to climb the royal rankings."
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-left text-xs text-muted uppercase tracking-wider">
                <th className="py-3 pr-4">Rank</th>
                <th className="py-3 pr-4">Player</th>
                <th className="py-3 pr-4 text-center">Games</th>
                <th className="py-3 pr-4 text-center">Wins</th>
                <th className="py-3 pr-4 text-center">Losses</th>
                <th className="py-3 pr-4 text-center">Win %</th>
                <th className="py-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((row) => {
                const isMe = row.id === user?.id;
                const rankStyle =
                  row.rank === 1
                    ? 'text-gold font-extrabold'
                    : row.rank === 2
                    ? 'text-slate-200 font-bold'
                    : row.rank === 3
                    ? 'text-amber-500 font-bold'
                    : 'text-muted';
                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      isMe ? 'bg-primary/10' : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    <td className={`py-3.5 pr-4 font-mono ${rankStyle}`}>
                      <span className="inline-flex items-center gap-1.5">
                        {row.rank === 1 && <Crown className="w-4 h-4 text-gold" />}
                        #{row.rank}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <Link
                        to={playerProfilePath(row.id)}
                        className="flex items-center gap-3 hover:text-gold transition-colors"
                      >
                        <PlayerAvatar
                          username={row.username}
                          color={row.avatarColor}
                          isOnline={row.isOnline}
                          size="sm"
                        />
                        <div>
                          <p className="font-semibold text-text">
                            {row.username}{' '}
                            {isMe && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/25 text-[#C4B5FD] ml-1">
                                You
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-[11px] text-muted">
                            {row.userCode}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="py-3.5 pr-4 text-center font-mono">
                      {row.totalGames}
                    </td>
                    <td className="py-3.5 pr-4 text-center font-mono text-emerald-400">
                      {row.totalWins}
                    </td>
                    <td className="py-3.5 pr-4 text-center font-mono text-red-400">
                      {row.totalLosses}
                    </td>
                    <td className="py-3.5 pr-4 text-center font-mono">
                      {row.winPercentage}%
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold text-gold">
                      {row.totalPoints}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </PageContainer>
  );
}
