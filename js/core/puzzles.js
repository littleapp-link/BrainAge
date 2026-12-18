// Puzzle generators for all games. Pure; pass `rand` to make tests repeatable.
                                        

                                
const int = (rand      , n        )         => Math.floor(rand() * n);

export function shuffle   (items              , rand       = Math.random)      {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = int(rand, i + 1); [a[i], a[j]] = [a[j] , a[i] ]; }
  return a;
}

/** Sudoku sizes per level: 4x4 (2x2 boxes), 6x6 (2x3 boxes), 9x9 (3x3 boxes). `holes` = cells to empty. */
export const SUDOKU = [
  { size: 4, boxRows: 2, boxCols: 2, holes: 7 },
  { size: 6, boxRows: 2, boxCols: 3, holes: 18 },
  { size: 9, boxRows: 3, boxCols: 3, holes: 45 },
]         ;
                                            

/** Can `v` go at `i` (row, column and box all free of it)? 0 = empty cell. */
export function fits(grid                   , shape       , i        , v        )          {
  const { size, boxRows, boxCols } = shape;
  const r = Math.floor(i / size), c = i % size;
  const br = r - (r % boxRows), bc = c - (c % boxCols);
  for (let k = 0; k < size; k++) {
    if (k !== c && grid[r * size + k] === v) return false;
    if (k !== r && grid[k * size + c] === v) return false;
    const x = (br + Math.floor(k / boxCols)) * size + bc + (k % boxCols);
    if (x !== i && grid[x] === v) return false;
  }
  return true;
}

/** Number of solutions, stopping at `limit`. Always fills the cell with the fewest choices first. */
export function countSolutions(grid          , shape       , limit = 2)         {
  let at = -1;
  let choices           = [];
  for (let i = 0; i < grid.length; i++) {
    if (grid[i]) continue;
    const c           = [];
    for (let v = 1; v <= shape.size; v++) if (fits(grid, shape, i, v)) c.push(v);
    if (at < 0 || c.length < choices.length) { at = i; choices = c; }
    if (c.length < 2) break;
  }
  if (at < 0) return 1;
  let n = 0;
  for (const v of choices) {
    grid[at] = v;
    n += countSolutions(grid, shape, limit - n);
    grid[at] = 0;
    if (n >= limit) break;
  }
  return n;
}

/** A puzzle with exactly one solution. May leave fewer holes than asked if more would make it ambiguous. */
export function sudoku(level       , rand       = Math.random)                                                         {
  const shape = SUDOKU[level];
  const { size, boxRows, boxCols } = shape;
  // Shuffle rows/columns inside their bands, the bands themselves, and the digits of a base pattern.
  const order = (inner        , outer        ) =>
    shuffle([...Array(outer).keys()], rand).flatMap((band) => shuffle([...Array(inner).keys()], rand).map((k) => band * inner + k));
  const rows = order(boxRows, size / boxRows), cols = order(boxCols, size / boxCols);
  const digits = shuffle([...Array(size).keys()].map((k) => k + 1), rand);
  const solution = rows.flatMap((r) => cols.map((c) => digits[(boxCols * (r % boxRows) + Math.floor(r / boxRows) + c) % size] ));
  const puzzle = [...solution];
  let holes = 0;
  for (const i of shuffle([...puzzle.keys()], rand)) {
    if (holes >= shape.holes) break;
    const keep = puzzle[i] ;
    puzzle[i] = 0;
    if (countSolutions(puzzle, shape) === 1) holes++;
    else puzzle[i] = keep;
  }
  return { shape, puzzle, solution };
}

                                                     
/** Easy: + and - up to 10. Normal: + and - up to 50. Hard: adds times tables. Answers are never negative. */
export function sums(level       , count = 10, rand       = Math.random)        {
  return Array.from({ length: count }, () => {
    const op = int(rand, level === 2 ? 3 : 2);
    if (op === 2) { const a = 2 + int(rand, 8), b = 2 + int(rand, 8); return { text: `${a} × ${b}`, answer: a * b }; }
    const top = [9, 30, 60][level] ;
    let a = 1 + int(rand, top), b = 1 + int(rand, top);
    if (op === 1) { if (a < b) [a, b] = [b, a]; return { text: `${a} − ${b}`, answer: a - b }; }
    return { text: `${a} + ${b}`, answer: a + b };
  });
}

export const PAIRS = [6, 8, 10]         ;
/** Big, easy-to-tell-apart emoji. */
export const PICTURES = ['🍎', '🐶', '🚗', '🌻', '🐟', '⚽', '☂️', '🔑', '🎂', '🌙', '🐘', '⏰']         ;
export const pairs = (level       , rand       = Math.random)           => {
  const some = shuffle(PICTURES, rand).slice(0, PAIRS[level]);
  return shuffle([...some, ...some], rand);
};

export const ORDER = [9, 16, 25]         ;
/** Numbers 1..n in random places. */
export const numberOrder = (level       , rand       = Math.random)           =>
  shuffle(Array.from({ length: ORDER[level] }, (_, i) => i + 1), rand);

export const ODD_ROUNDS = 8;
export const ODD_CELLS = [9, 12, 16]         ;
const ODD_SETS                                           = [
  [['🐶', '🐱'], ['🍎', '🍌'], ['🚗', '🚲'], ['🌙', '⭐'], ['🌻', '🍀']],
  [['🍊', '🍋'], ['🐭', '🐸'], ['🌲', '🌵'], ['6', '9'], ['🚌', '🚒']],
  [['O', 'Q'], ['8', 'B'], ['E', 'F'], ['P', 'R'], ['3', '8']],
];
                                                     
/** One cell differs from the rest; find it. */
export function oddRounds(level       , rand       = Math.random)        {
  return Array.from({ length: ODD_ROUNDS }, () => {
    const [same, other] = ODD_SETS[level] [int(rand, ODD_SETS[level] .length)] ;
    const odd = int(rand, ODD_CELLS[level]);
    return { cells: Array.from({ length: ODD_CELLS[level] }, (_, i) => (i === odd ? other : same)), odd };
  });
}

                                                                       
/** Shop change in whole dollars: easy pays $50, normal $100, hard $100 to $1000 with odd prices. */
export function changes(level       , count = 8, rand       = Math.random)           {
  return Array.from({ length: count }, () => {
    const paid = level === 0 ? 50 : level === 1 ? 100 : [100, 200, 500, 1000][int(rand, 4)] ;
    const price = 1 + int(rand, paid - 1);
    return { price, paid, answer: paid - price };
  });
}

export const MISSING_ROUNDS = 5;
export const MISSING_ITEMS = [4, 5, 6]         ;
                                                          
/** Some pictures; one will vanish and the player says which. */
export const missingRounds = (level       , rand       = Math.random)            =>
  Array.from({ length: MISSING_ROUNDS }, () => {
    const items = shuffle(PICTURES, rand).slice(0, MISSING_ITEMS[level]);
    return { items, gone: int(rand, items.length) };
  });

export const GLANCE_ROUNDS = 8;
export const GLANCE_MS = [2500, 1800, 1200]         ;
                                                         
/** A picture flashes in one cell of a 3x3 board; the player taps where it was. */
export const glanceRounds = (level       , rand       = Math.random)           =>
  Array.from({ length: GLANCE_ROUNDS }, () => ({ picture: PICTURES[int(rand, PICTURES.length)] , cell: int(rand, 9) }));
