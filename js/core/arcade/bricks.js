// 打磚塊 (Brick breaker): brick layouts per level and ball physics helpers. Bricks: 0 = none, 1-3 = hits needed.
export const BR_COLS = 8;

export function bricks(level        )             {
  const rows = Math.min(4 + Math.floor(level / 2), 9), shape = level % 5;
  return Array.from({ length: rows }, (_, r) => Array.from({ length: BR_COLS }, (_, c) => {
    const keep = shape === 0 ? true
      : shape === 1 ? (r + c) % 2 === 0 || r < 2
      : shape === 2 ? Math.abs(c - 3.5) <= r / 2 + 0.6
      : shape === 3 ? c !== 3 && c !== 4 || r % 2 === 0
      : r % 3 !== 2;
    if (!keep) return 0;
    const hp = 1 + Math.floor((level - 1) / 3) - (r > rows / 2 ? 1 : 0);
    return Math.max(1, Math.min(3, hp));
  }));
}

export const speedFor = (level        )         => Math.min(0.55 + level * 0.03, 0.95); // board widths per second

/** Bounce angle from where the ball meets the paddle: -1 (left edge) .. 1 (right edge) -> up to 60 degrees. */
export function paddleBounce(offset        , speed        )                             {
  const a = Math.max(-1, Math.min(1, offset)) * (Math.PI / 3);
  return { vx: speed * Math.sin(a), vy: -speed * Math.cos(a) };
}
