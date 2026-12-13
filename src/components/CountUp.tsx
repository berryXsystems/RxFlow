import * as React from 'react';
import { animate } from 'framer-motion';

export function CountUp({ from, to, format, delay = 0.3 }: { from: number; to: number; format: (n: number) => string; delay?: number }) {
  const [v, setV] = React.useState(from);
  React.useEffect(() => {
    const c = animate(from, to, { duration: 1.1, delay, ease: 'easeOut', onUpdate: setV });
    return () => c.stop();
  }, [from, to, delay]);
  return <>{format(v)}</>;
}
