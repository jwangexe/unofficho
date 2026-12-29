import { useEffect, useState } from 'react';

/** Draws the component again when the day changes, by the device's clock, so a page left open past midnight keeps to the dates. */
export function useToday() {
  const [today, setToday] = useState(() => new Date().toDateString());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      clearTimeout(timer);
      const now = new Date();
      setToday(now.toDateString());
      // A second late, as timers can run slightly early.
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      timer = setTimeout(check, midnight.getTime() - now.getTime());
    };
    check();
    // Timers stop while a device sleeps.
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}
