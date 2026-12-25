// 消滅星星 (PopStar): tap a group of 2+ touching blocks of one colour to pop it. Blocks fall down, empty columns close to the left.
// A group of n scores n*n*5. When no group is left, a bonus is paid for clearing the board. Reach the level's target to pass.
                                          

export const PS_SIZE = 10;
                              // colour 0..4, -1 empty; index = row * PS_SIZE + col, row 0 at the top

export const colours = (level        )         => (level <= 2 ? 4 : 5);
export const target = (level        )         => Math.min(1000 + (level - 1) * 250, 3500);
export const points = (n        )         => n * n * 5;
export const bonus = (left        )         => Math.max(0, 2000 - left * left * 20);

export function board(level        , rand       = Math.random)        {
  return Array.from({ length: PS_SIZE * PS_SIZE }, () => Math.floor(rand() * colours(level)));
}

/** All cells joined to i by the same colour (4 directions). */
export function group(cells       , i        )           {
  const colour = cells[i];
  if (colour === undefined || colour < 0) return [];
  const seen = new Set([i]), todo = [i];
  while (todo.length) {
    const k = todo.pop() , r = Math.floor(k / PS_SIZE), c = k % PS_SIZE;
    for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]         ) {
      const n = nr * PS_SIZE + nc;
      if (nr >= 0 && nr < PS_SIZE && nc >= 0 && nc < PS_SIZE && !seen.has(n) && cells[n] === colour) { seen.add(n); todo.push(n); }
    }
  }
  return [...seen];
}

/** Remove the group, let blocks fall, close empty columns to the left. */
export function pop(cells       , picked                   )        {
  const g = cells.map((v, i) => (picked.includes(i) ? -1 : v));
  const cols             = [];
  for (let c = 0; c < PS_SIZE; c++) {
    const col = [...Array(PS_SIZE).keys()].map((r) => g[r * PS_SIZE + c] ).filter((v) => v >= 0);
    if (col.length) cols.push(col);
  }
  const out = Array        (PS_SIZE * PS_SIZE).fill(-1);
  cols.forEach((col, c) => col.forEach((v, k) => { out[(PS_SIZE - col.length + k) * PS_SIZE + c] = v; }));
  return out;
}

export const hasMove = (cells       )          => cells.some((v, i) => v >= 0 && group(cells, i).length > 1);
export const left = (cells       )         => cells.filter((v) => v >= 0).length;
