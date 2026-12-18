// Board games: tile match (solvable by construction), sliding tiles and merge numbers. Pure; pass `rand` for repeatable tests.
                                        
                                         
import { shuffle } from './puzzles.js';

const int = (rand      , n        )         => Math.floor(rand() * n);

// ---- Tile match: pick two equal tiles that are free (end of a row, or beside an empty space).
export const TILE_COLS = 6;
export const TILE_ROWS = [3, 4, 5]         ;
export const TILE_FACES = ['一萬', '二萬', '三萬', '四萬', '五萬', '六萬', '七萬', '八萬', '九萬', '東', '南', '西', '北', '中', '發', '白']         ;

/** '' = taken away. A tile is free at either end of its row, or when the tile beside it is gone. */
export const isFree = (tiles                   , i        )          =>
  tiles[i] !== '' && (i % TILE_COLS === 0 || i % TILE_COLS === TILE_COLS - 1 || tiles[i - 1] === '' || tiles[i + 1] === '');

/** Built backwards: repeatedly take two free places and give them one face, so removing pairs in the reverse order always clears the board. */
export function tileBoard(level       , rand       = Math.random)           {
  const n = TILE_ROWS[level] * TILE_COLS;
  const faces = shuffle(TILE_FACES, rand);
  const open = Array        (n).fill('x'); // 'x' = still to place
  const out = Array        (n).fill('');
  for (let pair = 0; pair < n / 2; pair++) {
    const free = [...open.keys()].filter((i) => open[i] === 'x' && (i % TILE_COLS === 0 || i % TILE_COLS === TILE_COLS - 1 || open[i - 1] === '' || open[i + 1] === ''));
    const [a, b] = shuffle(free, rand)                    ;
    out[a] = out[b] = faces[pair] ;
    open[a] = open[b] = '';
  }
  return out;
}

// ---- Sliding tiles: slide numbered tiles into order using the empty square (0).
export const SLIDE = [{ size: 3, steps: 20 }, { size: 3, steps: 80 }, { size: 4, steps: 120 }]         ;
export const slideGoal = (size        )           => Array.from({ length: size * size }, (_, i) => (i === size * size - 1 ? 0 : i + 1));
export const isSlideSolved = (board                   )          => board.every((v, i) => v === (i === board.length - 1 ? 0 : i + 1));

const around = (size        , i        )           => {
  const r = Math.floor(i / size), c = i % size, out           = [];
  if (r > 0) out.push(i - size);
  if (r < size - 1) out.push(i + size);
  if (c > 0) out.push(i - 1);
  if (c < size - 1) out.push(i + 1);
  return out;
};

/** The board after tapping tile `i`, or null when it is not next to the empty square. */
export function slideMove(board                   , size        , i        )                  {
  const blank = board.indexOf(0);
  if (!around(size, blank).includes(i)) return null;
  const next = [...board];
  next[blank] = board[i] ;
  next[i] = 0;
  return next;
}

/** Shuffled by legal moves from the finished board, so it can always be solved. */
export function slideBoard(level       , rand       = Math.random)           {
  const { size, steps } = SLIDE[level];
  for (;;) {
    let board = slideGoal(size), last = -1;
    for (let k = 0; k < steps; k++) {
      const blank = board.indexOf(0);
      const options = around(size, blank).filter((i) => i !== last);
      const pick = options[int(rand, options.length)] ;
      board = slideMove(board, size, pick) ;
      last = blank;
    }
    if (!isSlideSolved(board)) return board;
  }
}

// ---- Merge numbers (like 2048): slide with four buttons, equal numbers join, reach the goal.
export const MERGE_SIZE = 4;
export const MERGE_TARGET = [64, 128, 256]         ;
                                                   

/** Cell numbers of line `k`, starting at the wall the tiles slide towards. */
function line(dir     , k        )           {
  const n = MERGE_SIZE, at = (r        , c        )         => r * n + c, order = [...Array(n).keys()];
  return order.map((j) => (dir === 'left' ? at(k, j) : dir === 'right' ? at(k, n - 1 - j) : dir === 'up' ? at(j, k) : at(n - 1 - j, k)));
}

/** One line slid towards its start: gaps closed, each pair joined once. */
export function slideLine(values                   )           {
  const packed = values.filter((v) => v !== 0), out           = [];
  for (let i = 0; i < packed.length; i++) {
    if (packed[i] === packed[i + 1]) { out.push(packed[i]  * 2); i++; } else out.push(packed[i] );
  }
  while (out.length < values.length) out.push(0);
  return out;
}

const spawn = (board          , rand      )       => {
  const empty = [...board.keys()].filter((i) => board[i] === 0);
  if (empty.length) board[empty[int(rand, empty.length)] ] = rand() < 0.9 ? 2 : 4;
};

export function mergeStart(rand       = Math.random)           {
  const board = Array        (MERGE_SIZE * MERGE_SIZE).fill(0);
  spawn(board, rand);
  spawn(board, rand);
  return board;
}

/** Slide in a direction; a new 2 (or 4) appears only when something moved. */
export function mergeMove(board                   , dir     , rand       = Math.random)                                      {
  const next = [...board];
  for (let k = 0; k < MERGE_SIZE; k++) {
    const cells = line(dir, k);
    slideLine(cells.map((i) => board[i] )).forEach((v, j) => { next[cells[j] ] = v; });
  }
  const moved = next.some((v, i) => v !== board[i]);
  if (moved) spawn(next, rand);
  return { board: next, moved };
}

export const canMerge = (board                   )          =>
  (['left', 'right', 'up', 'down']         ).some((d) => mergeMove(board, d, () => 0).moved);
