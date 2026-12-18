// Tile match: tap two equal tiles that are free (at a row end or beside a gap) until the board is clear.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { isFree, tileBoard, TILE_COLS } from '../../core/boards.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const tiles = tileBoard(level);
  let picked = -1, left = tiles.length;
  const buttons = tiles.map((face, i) => h('button', {
    type: 'button', class: 'tile', 'aria-label': t('tiles.aria', { face }),
    onclick: () => tap(i),
  }, ...(face.length === 2 ? [h('span', { class: 'tile-big' }, face[0]), h('span', { class: 'tile-suit' }, face[1])] : [h('span', { class: 'tile-honour' }, face)])));
  const paint = ()       => buttons.forEach((b, i) => {
    b.hidden = tiles[i] === '';
    b.classList.toggle('blocked', tiles[i] !== '' && !isFree(tiles, i));
    b.classList.toggle('picked', i === picked);
  });
  function tap(i        )       {
    if (tiles[i] === '') return;
    if (!isFree(tiles, i)) return kit.say(t('tiles.blocked'));
    if (picked < 0) { picked = i; paint(); return kit.say(t('tiles.picked')); }
    if (picked === i) { picked = -1; paint(); return; }
    if (tiles[picked] === tiles[i]) {
      tiles[picked] = tiles[i] = '';
      left -= 2;
      picked = -1;
      paint();
      kit.say(t('pairs.match'));
      if (left === 0) kit.done();
      return;
    }
    kit.mistake();
    kit.say(t('game.tryAgain'));
    picked = -1;
    paint();
  }
  kit.say(t('tiles.picked'));
  paint();
  return h('div', { class: 'tiles tiles-6' }, ...buttons);
}
