import { useEffect, useState } from 'react';

/**
 * Today's date key (yyyy-MM-dd), re-checked on a timer so it rolls over at midnight.
 * A key computed once at mount leaves a tab that stays open overnight showing yesterday as "today".
 * `getKey` must be a stable function (module-level), it is the effect's dependency.
 */
export function useTodayKey(getKey, intervalMs = 60 * 1000) {
  const [key, setKey] = useState(getKey);
  useEffect(() => {
    const t = setInterval(() => {
      const next = getKey();
      setKey((prev) => (prev === next ? prev : next));
    }, intervalMs);
    return () => clearInterval(t);
  }, [getKey, intervalMs]);
  return key;
}
