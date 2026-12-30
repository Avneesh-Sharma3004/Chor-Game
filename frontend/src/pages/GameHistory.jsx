import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import PageContainer from '../components/layout/PageContainer';
import Loader from '../components/common/Loader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import RoleBadge from '../components/game/RoleBadge';
import { statsService } from '../services/statsService';
import { formatDateTime, getErrorMessage } from '../utils/formatters';
import { notify } from '../components/common/Toast';

export default function GameHistory() {
  const [games, setGames] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const loadPage = async (page = 1) => {
    setLoading(true);
    try {
      const res = await statsService.getHistory(page, 15);
      setGames(res.data.games || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      notify.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPage(1);
  }, []);

  if (loading) {
    return <Loader message="Loading match history..." />;
  }

  return (
    <PageContainer
      title="Game History"
      subtitle={`${pagination.total} completed match${pagination.total === 1 ? '' : 'es'} recorded`}
    >
      {games.length === 0 ? (
        <div className="glass-panel p-8">
          <EmptyState
            icon={History}
            title="No games played yet"
            description="Every finished Chor-Sipahi round is permanently saved to MongoDB and shown here."
          />
        </div>
      ) : (
        <div className="space-y-4">
          {games.map((game) => (
            <div key={game.id} className="glass-panel p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono text-sm font-bold text-gold px-2.5 py-1 rounded-lg bg-gold/10 border border-gold/25">
                    {game.roomCode}
                  </span>
                  <span className="text-sm font-semibold text-text">
                    {game.roomName} • Round {game.roundNumber}
                  </span>
                  <span className="text-xs text-muted">
                    {formatDateTime(game.completedAt)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <RoleBadge role={game.myRole} size="sm" />
                  <Badge variant={game.myWon ? 'success' : 'danger'}>
                    {game.myWon ? 'WIN' : 'LOSE'}
                  </Badge>
                  <span className="font-mono font-bold text-gold text-sm">
                    +{game.myPoints} pts
                  </span>
                </div>
              </div>

              <div className="text-xs text-muted">
                Mantri <strong className="text-text">{game.mantriUsername}</strong>{' '}
                {game.isTimeout ? (
                  'timed out.'
                ) : (
                  <>
                    guessed <strong className="text-text">{game.guessedUsername}</strong>.
                  </>
                )}{' '}
                Actual Chor: <strong className="text-red-400">{game.actualChorUsername}</strong>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {game.players.map((p) => (
                  <div
                    key={p.userId}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-text truncate">{p.username}</p>
                      <p className="text-muted">{p.role}</p>
                    </div>
                    <span className="font-mono font-bold text-gold">+{p.points}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                size="sm"
                variant="ghost"
                icon={ChevronLeft}
                disabled={pagination.page <= 1}
                onClick={() => loadPage(pagination.page - 1)}
              >
                Prev
              </Button>
              <span className="text-xs font-mono text-muted">
                Page {pagination.page} / {pagination.totalPages}
              </span>
              <Button
                size="sm"
                variant="ghost"
                iconRight={ChevronRight}
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadPage(pagination.page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
