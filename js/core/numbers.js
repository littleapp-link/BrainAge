// Number games: digits to remember and "which is bigger" pairs. Pure; pass `rand` for repeatable tests.
                                        
                                         

const int = (rand      , n        )         => Math.floor(rand() * n);

export const DIGIT_ROUNDS = 5;
export const DIGIT_LENGTH = [4, 5, 6]         ;
/** Numbers to remember: the first digit is never 0, so the length is always clear. */
export const digitRounds = (level       , rand       = Math.random)           =>
  Array.from({ length: DIGIT_ROUNDS }, () =>
    Array.from({ length: DIGIT_LENGTH[level] }, (_, i) => String(i === 0 ? 1 + int(rand, 9) : int(rand, 10))).join(''));

export const BIGGER_ROUNDS = 10;
                                                     
                                                    

/** Easy: plain numbers. Normal: sums. Hard: sums, differences and times tables mixed. */
function side(level       , rand      )       {
  if (level === 0) { const n = 1 + int(rand, 99); return { text: String(n), value: n }; }
  const kind = level === 1 ? 0 : int(rand, 3);
  if (kind === 2) { const a = 3 + int(rand, 7), b = 3 + int(rand, 7); return { text: `${a} × ${b}`, value: a * b }; }
  const a = 5 + int(rand, 50), b = 5 + int(rand, 50);
  if (kind === 1) { const [x, y] = a < b ? [b, a] : [a, b]; return { text: `${x} − ${y}`, value: x - y }; }
  return { text: `${a} + ${b}`, value: a + b };
}

/** Two things to compare; they always differ by at least 3. */
export function biggerRounds(level       , count = BIGGER_ROUNDS, rand       = Math.random)            {
  return Array.from({ length: count }, () => {
    for (;;) {
      const left = side(level, rand), right = side(level, rand);
      if (Math.abs(left.value - right.value) >= 3) return { left, right };
    }
  });
}
