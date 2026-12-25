// The game collection: ids, feature flags (false = hidden and not playable), and whether a game has levels or is endless.
/** Lobby order: most famous games worldwide first (owner, 2026-12-23). */
export const ARCADE = ['sudoku', 'g2048', 'snake', 'bricks', 'blocks8', 'water', 'klotski', 'popstar', 'nono', 'links', 'onestroke', 'helix', 'ballz', 'rapid', 'hexfill', 'chain', 'shoot', 'merge1', 'triple', 'slices', 'hexclear', 'link', 'fall', 'slicer', 'rotate', 'legend', 'swipe1', 'hexnum', 'hexdice', 'pusher']         ;
                                               

export const ARCADE_FLAGS                            = {
  g2048: true,
  pusher: true,
  water: true,
  popstar: true,
  bricks: true,
  klotski: true,
  sudoku: true,
  chain: true,
  shoot: true,
  fall: true,
  link: true,
  legend: true,
  merge1: true,
  triple: true,
  hexnum: true,
  hexdice: true,
  swipe1: true,
  blocks8: true,
  hexclear: true,
  hexfill: true,
  nono: true,
  onestroke: true,
  links: true,
  rotate: true,
  ballz: true,
  snake: true,
  helix: true,
  rapid: true,
  slicer: true,
  slices: true,
};

/** Endless games keep a best score; level games move on to the next level after a win. */
export const ENDLESS                        = new Set          (['g2048', 'chain', 'shoot', 'fall', 'link', 'legend', 'merge1', 'triple', 'hexnum', 'hexdice', 'swipe1', 'blocks8', 'hexclear', 'ballz', 'snake', 'helix', 'rapid', 'slices', 'pusher']);
/** Not a lobby tile and never the daily game: 推銀機 has its own lobby card and is played with coins, not for stars. */
export const SPECIAL                        = new Set          (['pusher']);

export const isArcade = (id        )                 => (ARCADE                     ).includes(id);
export const arcadeOn = (id        )          => isArcade(id) && ARCADE_FLAGS[id];
