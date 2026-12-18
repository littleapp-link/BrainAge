// Tiny SVG helper like h(): s('line', { x1: 0 }) builds SVG elements safely (no innerHTML).
const NS = 'http://www.w3.org/2000/svg';

export function s(tag        , attrs                                  = {}, ...children                         )             {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const c of children) el.append(c);
  return el;
}
