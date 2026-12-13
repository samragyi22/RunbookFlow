import { useEffect, useState } from 'react';

const computeElapsed = (startedAt) => {
  if (!startedAt) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
};

// Elapsed seconds derived from a server timestamp so timers survive page refreshes.
const useElapsed = (startedAt, active = true) => {
  const [elapsed, setElapsed] = useState(() => computeElapsed(startedAt));

  useEffect(() => {
    setElapsed(computeElapsed(startedAt));

    if (!active || !startedAt) {
      return undefined;
    }

    const interval = setInterval(() => {
      setElapsed(computeElapsed(startedAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAt, active]);

  return elapsed;
};

export default useElapsed;
