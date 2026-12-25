// Applies core/fit to the viewport meta on touch screens (tablets get the phone layout scaled up), and again after rotating.
import { layoutWidth } from '../core/fit.js';

export function fitScreen()       {
  const meta = document.querySelector                 ('meta[name="viewport"]');
  if (!meta || !matchMedia('(pointer: coarse)').matches) return;
  const apply = ()       => {
    const portrait = matchMedia('(orientation: portrait)').matches;
    const a = screen.width, b = screen.height;
    const w = portrait ? Math.min(a, b) : Math.max(a, b), h = portrait ? Math.max(a, b) : Math.min(a, b);
    const lw = layoutWidth(w, h);
    const scale = lw ? (w / lw).toFixed(3) : '1';
    meta.content = `width=${lw ?? 'device-width'}, initial-scale=${scale}, minimum-scale=${scale}, maximum-scale=${scale}, user-scalable=no, viewport-fit=cover`;
  };
  apply();
  addEventListener('orientationchange', apply);
  matchMedia('(orientation: portrait)').addEventListener('change', apply);
}
