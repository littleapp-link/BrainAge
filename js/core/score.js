// Scoring rules: time-based game score (faster = higher), Brain Age, and the rise when you stop playing. Pure, no DOM.
export const GAMES = ['sudoku', 'sums', 'pairs', 'order', 'odd', 'change', 'missing', 'glance', 'digits', 'bigger', 'stroop', 'idiom', 'clock', 'tiles', 'slide', 'merge']         ;
                                            
                               // easy, normal, hard

/** Best score per level: a harder level can earn more. */
export const LEVEL_MAX = [80, 90, 100]         ;
export const MIN_SCORE = 10; // finishing always counts
export const MISTAKE_SECONDS = 5;

/** [fast, slow] seconds per game and level: at `fast` or better = full marks, at `slow` or worse = MIN_SCORE. Tune after real play. */
export const PAR                                              = {
  sudoku: [[40, 240], [150, 720], [480, 2100]],
  sums: [[25, 120], [40, 180], [60, 270]],
  pairs: [[25, 120], [45, 210], [70, 300]],
  order: [[10, 50], [25, 110], [45, 190]],
  odd: [[10, 55], [15, 75], [20, 95]],
  change: [[30, 140], [45, 200], [60, 280]],
  missing: [[20, 90], [30, 130], [40, 180]],
  glance: [[25, 100], [35, 130], [45, 160]],
  digits: [[25, 100], [40, 160], [55, 220]],
  bigger: [[15, 70], [25, 100], [35, 140]],
  stroop: [[15, 70], [25, 100], [35, 140]],
  idiom: [[20, 90], [30, 130], [45, 180]],
  clock: [[20, 90], [30, 130], [45, 180]],
  tiles: [[30, 150], [50, 240], [75, 360]],
  slide: [[30, 150], [60, 280], [150, 600]],
  merge: [[60, 240], [120, 420], [240, 780]],
};

export function gameScore(game        , level       , seconds        , mistakes        )         {
  const [fast, slow] = PAR[game][level] ;
  const used = seconds + mistakes * MISTAKE_SECONDS;
  const ratio = Math.min(1, Math.max(0, (slow - used) / (slow - fast)));
  return Math.round(MIN_SCORE + ratio * (LEVEL_MAX[level] - MIN_SCORE));
}

/** 1 to 3 stars: share of the level's top score. Everyone who finishes gets at least one. */
export const stars = (score        , level       )            => (score >= LEVEL_MAX[level] * 0.85 ? 3 : score >= LEVEL_MAX[level] * 0.5 ? 2 : 1);

/** Games that need a language's own content (idioms are Chinese). Missing = playable in every language. */
export const GAME_LANGS                                             = { idiom: ['zh-HK'] };
export const playableIn = (game        , lang        )          => GAME_LANGS[game]?.includes(lang) ?? true;

export const GAMES_FOR_AGE = 3; // different games needed before an age is shown
export const YOUNGEST = 30;
export const OLDEST = 85;
export const RUST_MAX = 15; // most years that idling can add
export const RUST_GRACE = 2; // missed days that cost nothing
export const RUST_HEAL = 2; // years removed by each finished game

                                                                                                 
                       
                                                                            
                                                                         
                                                              
                         
                  
 
export const emptySave = ()       => ({ skill: {}, best: {}, rust: 0, lastDay: null, history: [] });

/** Calendar day number in the player's own time zone. */
export const dayNumber = (d      )         => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

/** Idle years today: what was left, plus 1 for every missed day after the grace day. A clock moved backwards adds nothing. */
export function rustOn(save      , today        )         {
  if (save.lastDay === null) return 0;
  const missed = Math.max(0, today - save.lastDay - 1);
  return Math.min(RUST_MAX, save.rust + Math.max(0, missed - RUST_GRACE));
}

/** Brain age from the games played so far, or null until GAMES_FOR_AGE different games are done. Lower is better. */
export function brainAge(save      , today        )                {
  const skills = Object.values(save.skill);
  if (skills.length < GAMES_FOR_AGE) return null;
  const avg = skills.reduce((a, b) => a + b, 0) / skills.length;
  return Math.min(OLDEST, Math.max(YOUNGEST, Math.round(80 - avg * 0.5) + rustOn(save, today)));
}

export const bestKey = (game        , level       )         => `${game}:${level}`;

/** New save after a finished game. Skill moves 40% toward the new score, so one bad day is not a disaster. */
export function record(save      , play      )       {
  const old = save.skill[play.game];
  const skill = old === undefined ? play.score : Math.round(old * 0.6 + play.score * 0.4);
  const key = bestKey(play.game, play.level);
  return {
    skill: { ...save.skill, [play.game]: skill },
    best: { ...save.best, [key]: Math.min(save.best[key] ?? Infinity, play.seconds) },
    rust: Math.max(0, rustOn(save, play.day) - RUST_HEAL),
    lastDay: Math.max(save.lastDay ?? play.day, play.day),
    history: [...save.history, play].slice(-60),
  };
}

/** Stored text -> save. Anything broken or unknown starts fresh instead of crashing the app. */
/** Saves from older versions (a missing lastDay) or with broken numbers are dropped, never half-used. */
export function parseSave(text               )       {
  try {
    const v = JSON.parse(text ?? '')        ;
    const nums = (o        )          => Object.values(o).every((n) => typeof n === 'number' && Number.isFinite(n));
    if (v && typeof v.skill === 'object' && typeof v.best === 'object' && Array.isArray(v.history) && Number.isFinite(v.rust)
      && nums(v.skill) && nums(v.best) && (v.lastDay === null || Number.isFinite(v.lastDay))) return v;
  } catch { /* fall through */ }
  return emptySave();
}
