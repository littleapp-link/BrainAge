// Shared look for number tiles: 2048 colours for powers of two, candy colours for small counting numbers.
export const numClass = (v        , plus = false)         => (plus ? `nt k${(v - 1) % 11}` : `nt v${v > 2048 ? 'big' : v}`);
export const short = (v        )         => (v >= 100_000 ? `${Math.round(v / 1000)}K` : String(v));
