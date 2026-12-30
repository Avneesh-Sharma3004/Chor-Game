export const formatRelativeTime = (dateInput) => {
  if (!dateInput) return 'Just now';
  const diffSec = Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000);
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(dateInput).toLocaleDateString();
};

export const formatDateTime = (dateInput) => {
  if (!dateInput) return '-';
  return new Date(dateInput).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getInitials = (name = '') => {
  const clean = name.trim();
  if (!clean) return '?';
  const parts = clean.split(/[\s_]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
};

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  return (
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
};
