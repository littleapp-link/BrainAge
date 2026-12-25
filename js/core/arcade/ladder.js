// Level ladders for the puzzle games: many levels in difficulty bands (入門 … 大師), a fixed puzzle per level, band jumps, endless difficulty. Pure.
                                          
                                              

/** One band: `per` levels whose game difficulty runs from d[0] to d[1] (the game's own level number). */
                                                                                
                                                                  

/** Per game: levels per band, then each band's difficulty range. Sudoku's difficulty is the number of empty cells. */
const PLAN                                                                                        = {
  sudoku: { per: 100, d: [[32, 40], [41, 45], [46, 49], [50, 52], [53, 54], [55, 56]] },
  water: { per: 50, d: [[1, 4], [5, 8], [9, 11], [12, 13], [14, 15], [16, 16]] },
  klotski: { per: 10, d: [[1, 10], [11, 20], [21, 30], [31, 40]] },
  popstar: { per: 50, d: [[1, 2], [3, 5], [6, 8], [9, 11]] },
  bricks: { per: 50, d: [[1, 3], [4, 7], [8, 11], [12, 14]] },
  nono: { per: 50, d: [[1, 4], [5, 8], [9, 12], [13, 16]] },
  links: { per: 50, d: [[1, 4], [5, 7], [8, 10], [11, 14]] },
  onestroke: { per: 50, d: [[1, 4], [5, 7], [8, 10], [11, 14]] },
  hexfill: { per: 50, d: [[1, 3], [4, 6], [7, 9], [10, 12]] },
  slicer: { per: 50, d: [[1, 4], [5, 8], [9, 12], [13, 16]] },
  rotate: { per: 50, d: [[1, 3], [4, 6], [7, 11], [12, 17]] },
};

export const LADDERS                                    = Object.fromEntries(
  Object.entries(PLAN).map(([id, p]) => {
    const bands = p.d.map((d, k) => ({ from: k * p.per + 1, to: (k + 1) * p.per, d }));
    return [id, { bands, levels: bands.length * p.per }];
  }),
);

export const ladder = (id          )                     => LADDERS[id];
export const hasLadder = (id          )          => id in LADDERS;

/** The band a level is in (levels past the end stay in the last band). */
export function bandOf(l        , level        )         {
  const k = l.bands.findIndex((b) => level >= b.from && level <= b.to);
  return k < 0 ? l.bands.length - 1 : k;
}

/** The game's own difficulty for a ladder level, rising evenly through its band. */
export function difficulty(id          , level        )         {
  const l = LADDERS[id];
  if (!l) return level;
  const b = l.bands[bandOf(l, level)] , [d0, d1] = b.d;
  const at = Math.min(level, b.to) - b.from, per = b.to - b.from + 1;
  return d0 + Math.floor((at * (d1 - d0 + 1)) / per);
}

/** Endless mode: difficulty starts at the chosen band and rises one step every 2 puzzles solved, up to the hardest. */
export function endlessDifficulty(id          , band        , solved        )         {
  const l = LADDERS[id];
  if (!l) return 1;
  const start = l.bands[Math.min(Math.max(0, band), l.bands.length - 1)] .d[0], top = l.bands[l.bands.length - 1] .d[1];
  return Math.min(top, start + Math.floor(solved / 2));
}

/** Levels a player may start: any cleared level, the current one, and the first level of any band (a jump challenge). */
export function canStart(id          , level        , current        )          {
  if (!Number.isInteger(level) || level < 1) return false;
  if (level <= current) return true;
  const l = LADDERS[id];
  return !!l && l.bands.some((b) => b.from === level);
}

/** A repeatable random source: the same game and level always give the same puzzle. */
export function seeded(id          , level        )       {
  let a = level * 2654435761;
  for (const ch of id) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
