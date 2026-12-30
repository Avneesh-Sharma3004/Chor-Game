import Avatar from '../common/Avatar';
import OnlineIndicator from './OnlineIndicator';

export default function PlayerAvatar({
  username,
  color = '#7C5CFC',
  isOnline,
  size = 'md',
  className = '',
}) {
  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <Avatar username={username} color={color} size={size} />
      {typeof isOnline === 'boolean' && (
        <span className="absolute -bottom-0.5 -right-0.5">
          <OnlineIndicator isOnline={isOnline} size={size === 'lg' || size === 'xl' ? 'md' : 'sm'} />
        </span>
      )}
    </div>
  );
}
