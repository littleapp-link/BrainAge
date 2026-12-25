// Illustrated game guide (圖文並茂): a picture of the real board with an animated finger showing the move, then goal / how / tip.
import { h } from '../../dom.js';
import { t,          } from '../../i18n/index.js';
                                                              
import { s as svg } from '../svg.js';

/** How the finger moves over the picture: one tap, two taps (here, then there), a quick swipe, or a slow drag. */
                                              
/** Per game: the move, and where it starts and ends, in % of the picture (x, y). */
export const GESTURE                                                             = {
  sudoku: ['tap2', 6, 6, 10, 84], g2048: ['swipe', 25, 50, 85, 50], snake: ['drag', 70, 75, 30, 75], bricks: ['drag', 45, 92, 80, 92],
  blocks8: ['drag', 15, 88, 45, 40], water: ['tap2', 10, 50, 74, 50], klotski: ['drag', 33, 53, 33, 30], popstar: ['tap', 50, 50],
  nono: ['drag', 30, 44, 78, 44], links: ['drag', 50, 50, 32, 68], onestroke: ['drag', 54, 89, 54, 45], helix: ['drag', 30, 55, 72, 55],
  ballz: ['drag', 50, 80, 32, 40], rapid: ['tap', 82, 70], hexfill: ['drag', 15, 82, 45, 35], chain: ['tap', 30, 55],
  shoot: ['tap', 62, 45], merge1: ['tap', 50, 42], triple: ['tap', 50, 55], slices: ['tap', 50, 47], hexclear: ['drag', 18, 88, 50, 40],
  link: ['drag', 20, 42, 60, 42], fall: ['tap', 30, 55], slicer: ['swipe', 15, 50, 85, 50], rotate: ['tap', 34, 33], legend: ['tap', 50, 45],
  swipe1: ['swipe', 30, 50, 85, 50], hexnum: ['tap', 50, 60], hexdice: ['tap', 50, 60], pusher: ['tap', 50, 34],
};

/** The guide for one game: picture with the finger, then three steps. */
export function guideView(id          )              {
  const [move, x0, y0, x1 = x0, y1 = y0] = GESTURE[id];
  const step = (icon        , title     , body     )              =>
    h('li', { class: 'guide-step' }, h('span', { class: 'guide-icon', 'aria-hidden': 'true' }, icon),
      h('div', {}, h('b', {}, t(title)), h('p', {}, t(body))));
  return h('div', { class: 'guide' },
    h('figure', { class: 'guide-pic' },
      h('img', { src: `art/guide/${id}.webp`, alt: t('guide.picAlt'), loading: 'lazy', decoding: 'async' }),
      h('span', { class: `guide-finger ${move}`, 'aria-hidden': 'true', style: `--x0:${x0}%;--y0:${y0}%;--x1:${x1}%;--y1:${y1}%` }),
      move === 'tap' ? false : svg('svg', { class: 'guide-trail', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
        svg('line', { x1: x0, y1: y0, x2: x1, y2: y1, 'vector-effect': 'non-scaling-stroke' }))),
    h('ol', { class: 'guide-steps' },
      step('🎯', 'guide.goal', `guide.${id}.goal`       ),
      step('👆', 'guide.how', `guide.${id}.how`       ),
      step('⭐', 'guide.tip', `guide.${id}.tip`       )));
}
