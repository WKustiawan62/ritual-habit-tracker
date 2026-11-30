import { useEffect, useState } from 'react';
import { todayAsString } from '../domain/date';

export function useToday(): string {
  const [today, setToday] = useState(todayAsString);

  useEffect(() => {
    const refresh = () => setToday(todayAsString());
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return today;
}
