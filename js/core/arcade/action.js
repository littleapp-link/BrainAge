// Pure rules for the action games, so they can be tested without a screen.
                                          

// ---- 彈來彈趣 (like Ballz): a row of numbered blocks comes down each turn; ball pickups add balls.
export const BZ_COLS = 7, BZ_ROWS = 9;
export function ballzRow(turn        , rand       = Math.random)           {
  const row = Array        (BZ_COLS).fill(0), count = 2 + Math.floor(rand() * 4);
  const slots = [...Array(BZ_COLS).keys()].sort(() => rand() - 0.5);
  slots.slice(0, count).forEach((c) => { row[c] = rand() < 0.25 ? turn * 2 : turn; });
  row[slots[count] ] = -1; // -1 = +1 ball pickup
  return row;
}

// ---- 蛇蛇衝刺: a wall of blocks with values; the snake loses one ball per point it breaks.
export function snakeWall(distance        , length        , rand       = Math.random)           {
  const easy = Math.floor(rand() * 5);
  return [0, 1, 2, 3, 4].map((k) => (k === easy ? 1 + Math.floor(rand() * Math.max(1, length - 1)) : rand() < 0.2 ? 0 : 1 + Math.floor(rand() * (4 + distance / 400))));
}
export const breakWall = (length        , value        )                                    => ({ length: length - value, dead: length - value < 1 });

// ---- 球球向下跳 (Helix Jump, flat): floors with a gap and red danger parts; the floors shift together.
export const HX_SEGS = 12;
export function helixFloor(depth        , rand       = Math.random)           {
  const f = Array        (HX_SEGS).fill(1), gap = Math.floor(rand() * HX_SEGS);
  f[gap] = 0; f[(gap + 1) % HX_SEGS] = 0;
  const reds = Math.min(4, Math.floor(depth / 3));
  for (let k = 0; k < reds; k++) { const s = Math.floor(rand() * HX_SEGS); if (f[s]) f[s] = 2; }
  return f; // 0 gap, 1 safe, 2 danger
}
export const segAt = (x        , shift        )         => ((Math.floor((x - shift) * HX_SEGS) % HX_SEGS) + HX_SEGS) % HX_SEGS;

// ---- 切割的線 (like JezzBall): cut a rectangle; keep the part with the ball.
                                                                    
export function cut(r      , vertical         , at        , ball                          )       {
  if (vertical) return ball.x < at ? { ...r, w: at - r.x } : { ...r, x: at, w: r.x + r.w - at };
  return ball.y < at ? { ...r, h: at - r.y } : { ...r, y: at, h: r.y + r.h - at };
}
export const areaLeft = (r      , start      )         => (r.w * r.h) / (start.w * start.h);
export const cutTarget = (level        )         => Math.max(0.15, 0.45 - level * 0.02);

// ---- 完美拼接 (like Slices): six plates with six slots; a piece covers some slots; a full plate clears.
                              
export function slicePiece(rand       = Math.random)            {
  const p = Array         (6).fill(false), n = 1 + Math.floor(rand() * 3), start = Math.floor(rand() * 6);
  for (let k = 0; k < n; k++) p[(start + (rand() < 0.75 ? k : k * 2)) % 6] = true;
  return p;
}
export const fitsPlate = (plate       , piece                    )          => piece.every((v, k) => !v || !plate[k]);
export const fillPlate = (plate       , piece                    )        => plate.map((v, k) => v || piece[k] );
export const plateFull = (plate       )          => plate.every(Boolean);
