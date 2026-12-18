// Clock reading: a time to draw on an analogue clock, and four answers that include the usual mix-ups. Pure.
                                        
                                         
import { shuffle } from './puzzles.js';

export const CLOCK_ROUNDS = 8;
                                                                                               

const wrap = (h        )         => ((((h - 1) % 12) + 12) % 12) + 1;
export const showTime = (hour        , minute        )         => `${wrap(hour)}:${String(minute).padStart(2, '0')}`;

/** Easy: whole hours. Normal: quarter hours. Hard: every 5 minutes. */
export function clockRounds(level       , rand       = Math.random, count = CLOCK_ROUNDS)               {
  const minutes = level === 0 ? [0] : level === 1 ? [0, 15, 30, 45] : Array.from({ length: 12 }, (_, i) => i * 5);
  return Array.from({ length: count }, () => {
    const hour = 1 + Math.floor(rand() * 12);
    const minute = minutes[Math.floor(rand() * minutes.length)] ;
    const right = showTime(hour, minute);
    // Hands swapped, an hour off, the other quarter: the mistakes people really make.
    const pool = [showTime(hour + 1, minute), showTime(hour - 1, minute), showTime(hour + 2, minute), showTime(hour - 2, minute)];
    if (level > 0) pool.unshift(showTime(Math.floor(minute / 5) || 12, (hour % 12) * 5), showTime(hour, (minute + 30) % 60), showTime(hour, (minute + 15) % 60), showTime(hour, (minute + 45) % 60));
    const wrong = [...new Set(shuffle(pool, rand))].filter((o) => o !== right).slice(0, 3);
    const options = shuffle([right, ...wrong], rand);
    return { hour, minute, options, answer: options.indexOf(right) };
  });
}
