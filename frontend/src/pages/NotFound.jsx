import { Link } from 'react-router-dom';
import { Crown, Home } from 'lucide-react';
import Button from '../components/common/Button';
import { ROUTES } from '../constants/routes';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6 text-center">
      <div className="glass-panel p-10 max-w-md w-full space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-gold/15 border border-gold/30 flex items-center justify-center mx-auto text-gold">
          <Crown className="w-8 h-8" />
        </div>
        <h1 className="font-display text-5xl font-extrabold text-text">404</h1>
        <p className="text-sm text-muted">
          This chamber of the royal court does not exist or has been closed.
        </p>
        <Link to={ROUTES.HOME} className="inline-block pt-2">
          <Button variant="gold" icon={Home}>
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
