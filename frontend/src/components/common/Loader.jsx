import { Crown } from 'lucide-react';
import Spinner from './Spinner';

export default function Loader({
  message = 'Loading...',
  fullScreen = false,
}) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
      <div className="relative flex items-center justify-center">
        <Spinner size="lg" />
        <Crown className="w-4 h-4 text-gold absolute" />
      </div>
      <p className="text-sm text-muted font-medium">{message}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        {content}
      </div>
    );
  }
  return content;
}
