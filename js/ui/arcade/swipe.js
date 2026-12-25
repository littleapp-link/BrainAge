// Swipe and arrow-key input for board games.
                                                    

export function onSwipe(el             , go                   , alive               )       {
  let x = 0, y = 0, down = false;
  el.addEventListener('pointerdown', (e) => { down = true; x = e.clientX; y = e.clientY; });
  el.addEventListener('pointerup', (e) => {
    if (!down) return;
    down = false;
    const dx = e.clientX - x, dy = e.clientY - y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  });
  const keys                       = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  const onKey = (e               )       => {
    if (!alive()) return document.removeEventListener('keydown', onKey);
    const d = keys[e.key];
    if (d) { e.preventDefault(); go(d); }
  };
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', () => document.removeEventListener('keydown', onKey), { once: true });
}
