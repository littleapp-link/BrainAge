// Drag a piece from the tray: a copy follows the finger (lifted above it so the finger does not hide it); the game previews and drops.
                                                                                                                             

export function draggable(el             , makeGhost                   , hooks           )       {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const ghost = makeGhost();
    ghost.classList.add('ghost');
    document.body.append(ghost);
    const lift = e.pointerType === 'mouse' ? 0 : 70;
    const place = (x        , y        )                   => { ghost.style.left = `${x}px`; ghost.style.top = `${y - lift}px`; return [x, y - lift]; };
    let [gx, gy] = place(e.clientX, e.clientY);
    hooks.over(gx, gy);
    const move = (m              )       => { [gx, gy] = place(m.clientX, m.clientY); hooks.over(gx, gy); };
    const up = ()       => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel);
      ghost.remove(); hooks.drop(gx, gy);
    };
    const cancel = ()       => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); ghost.remove(); hooks.cancel(); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
  });
}

/** Hexagon geometry in percent of a square board: pointy-top hexes, axial (q, r). */
export const hexPos = (q        , r        , w        )                   => [50 + (q + r / 2) * w, 50 + r * w * 0.866];
export function toAxial(xPct        , yPct        , w        )                   {
  const r = (yPct - 50) / (w * 0.866), q = (xPct - 50) / w - r / 2;
  let rx = Math.round(q), rz = Math.round(r);
  const ry = Math.round(-q - r), dx = Math.abs(rx - q), dz = Math.abs(rz - r), dy = Math.abs(ry - (-q - r));
  if (dx > dy && dx > dz) rx = -ry - rz; else if (dz > dy) rz = -rx - ry;
  return [rx, rz];
}

/** A hexagon piece. In the tray it is centred in its box; as a drag ghost its first hexagon sits exactly on the point. */
export function hexPiece(h                                                                                             , cells                             , cls                       , w        , ghost         )              {
  const pts = cells.map(([q, r]) => [(q + r / 2) * w, r * w * 0.866]         );
  const minX = Math.min(...pts.map((p) => p[0])), maxX = Math.max(...pts.map((p) => p[0])), minY = Math.min(...pts.map((p) => p[1])), maxY = Math.max(...pts.map((p) => p[1]));
  const box = ghost ? 'width:0;height:0' : `width:${maxX - minX + w}px;height:${maxY - minY + w * 1.15}px`;
  const dx = ghost ? 0 : w / 2 - minX, dy = ghost ? 0 : (w * 1.15) / 2 - minY;
  return h('div', { class: 'hxpiece', style: box }, ...pts.map(([x, y], k) => h('span', { class: `hx6 ${cls(k)}`, style: `left:${x + dx}px;top:${y + dy}px;width:${w * 0.96}px` })));
}
