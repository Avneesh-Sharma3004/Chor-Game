import { useEffect, useState } from 'react';

/**
 * Computes remaining seconds from an ISO deadline string synced with serverTime.
 */
export const useCountdown = (deadlineIso, serverTimeIso) => {
  const computeOffset = () => {
    if (!serverTimeIso) return 0;
    return new Date(serverTimeIso).getTime() - Date.now();
  };

  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (!deadlineIso) return 0;
    const offset = computeOffset();
    return Math.max(
      0,
      Math.ceil((new Date(deadlineIso).getTime() - (Date.now() + offset)) / 1000)
    );
  });

  useEffect(() => {
    if (!deadlineIso) {
      setSecondsLeft(0);
      return undefined;
    }
    const offset = computeOffset();
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(deadlineIso).getTime() - (Date.now() + offset)) / 1000)
      );
      setSecondsLeft(remaining);
    };
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadlineIso, serverTimeIso]);

  return secondsLeft;
};
