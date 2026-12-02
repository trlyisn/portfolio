import { useEffect, useState } from 'react';
import { useReducedMotion } from './hooks.ts';

/** Types `text` out once, with a block cursor. Screen readers get the full text immediately. */
export function Typed({ text, speed = 28, delay = 0, cursor = true }: { text: string; speed?: number; delay?: number; cursor?: boolean }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? text.length : 0);

  useEffect(() => {
    if (reduce) { setN(text.length); return; }
    setN(0);
    let i = 0;
    let id: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      id = setInterval(() => {
        i++;
        setN(i);
        if (i >= text.length) clearInterval(id);
      }, speed);
    }, delay);
    return () => { clearTimeout(start); clearInterval(id); };
  }, [text, speed, delay, reduce]);

  return (
    <span className="typed">
      <span aria-hidden="true">{text.slice(0, n)}</span>
      <span className="sr-only">{text}</span>
      {cursor && <span className="cursor" aria-hidden="true">█</span>}
    </span>
  );
}
