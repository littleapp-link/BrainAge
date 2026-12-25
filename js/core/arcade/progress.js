// Per-game progress kept on the device: best score, next level, plays, stars earned; total stars and today's challenge.
// Broken saves start fresh.
import { ARCADE, ENDLESS, SPECIAL, arcadeOn,               } from './registry.js';

/** eb: endless-mode best (puzzles solved in a row), puzzle games only. */
                                                                                                        
/**
 * 推銀機 coins as two totals that only grow (cin: every coin ever received, cout: every coin dropped), so merging two saves
 * by the larger of each can never bring spent coins back. spent: stars changed into coins (stars to spend = earned − spent).
 */
                                                                                                                                                    
                                                                                                         
                               
                                                                                                                       
                                                           
export const coinsOf = (p          )         => Math.max(0, (p.cin ?? 0) - (p.cout ?? 0));
/** Highest number kept from storage or a code; anything larger is clamped. */
export const CAP = 2 ** 40;

export const DAILY_BONUS = 3;
export const blank = ()               => ({ best: 0, level: 1, plays: 0, stars: 0 });
export const of = (p          , id          )               => ({ ...blank(), ...p[id] });
export const earnedStars = (p          )         => ARCADE.reduce((s, id) => s + (p[id]?.stars ?? 0), 0);
/** Stars the player has now: everything earned minus what was changed into coins. */
export const totalStars = (p          )         => Math.max(0, earnedStars(p) - (p.spent ?? 0));

/** Today's challenge: one game picked from the day number, the same for everyone. */
export function dailyGame(day        )           {
  const on = ARCADE.filter((id) => arcadeOn(id) && !SPECIAL.has(id));
  return on[((day * 2654435761) >>> 0) % on.length] ;
}
export const dayNumber = (d      )         => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000);

export function parseProgress(text               )           {
  try {
    const v = JSON.parse(text ?? '{}')                           ;
    if (!v || typeof v !== 'object') return {};
    const out           = {};
    for (const id of ARCADE) {
      const g = v[id]                                     ;
      if (!g || ![g.best, g.level, g.plays].every((n) => Number.isFinite(n) && n  >= 0) || g.level  < 1) continue;
      const stars = Number.isFinite(g.stars) && g.stars  >= 0 ? g.stars  : 0;
      const n = (x        )         => Math.min(CAP, Math.floor(x));
      out[id] = { best: n(g.best ), level: n(g.level ), plays: n(g.plays ), stars: n(stars) };
      if (Number.isFinite(g.eb) && g.eb  >= 0) out[id] .eb = n(g.eb );
    }
    if (typeof v.last === 'string' && (ARCADE                     ).includes(v.last)) out.last = v.last            ;
    if (Number.isFinite(v.dailyDone)) out.dailyDone = v.dailyDone          ;
    for (const k of ['cin', 'cout', 'spent', 'xp']         ) if (Number.isFinite(v[k]) && (v[k]          ) >= 0) out[k] = Math.min(CAP, Math.floor(v[k]          ));
    if (Number.isFinite(v.rf) && (v.rf          ) > 0) out.rf = Math.floor(v.rf          );
    for (const [k, len] of [['pz', 12], ['sc', 3], ['pi', 3], ['po', 3]]         ) {
      const a = v[k];
      if (Array.isArray(a) && a.length === len && a.every((x) => Number.isFinite(x) && x >= 0)) out[k] = a.map((x        ) => Math.min(CAP, Math.floor(x)));
    }
    return out;
  } catch { return {}; }
}

/** After a game: best kept, level up on a win (level games), stars added. Endless games earn a star for a new best.
 * Finishing today's challenge once adds the daily bonus. */
export function finish(p          , id          , r                                                                                    , today = -1) 
                                                                       {
  const g = of(p, id), daily = today >= 0 && p.dailyDone !== today && dailyGame(today) === id;
  if (r.endless) {
    // Puzzle games' endless mode: the score is puzzles solved in a row; a new record earns a star. Levels are untouched.
    const newBest = r.score > (g.eb ?? 0);
    const earned = (newBest ? 1 : 0) + (daily ? DAILY_BONUS : 0);
    const next           = { ...p, last: id, [id]: { ...g, plays: g.plays + 1, stars: g.stars + earned, eb: Math.max(g.eb ?? 0, r.score) } };
    if (daily) next.dailyDone = today;
    return { next, newBest, earned, daily };
  }
  const newBest = r.score > g.best && r.score > 0;
  const at = r.level ?? g.level;
  const replay = at < g.level; // replaying a cleared level: no level up, no stars (no farming)
  // A win on a later level (a band jump) moves the ladder past it: every level below counts as cleared.
  const level = !ENDLESS.has(id) && r.won && !replay ? Math.max(g.level, at) + 1 : g.level;
  const earned = (ENDLESS.has(id) ? (newBest ? 1 : 0) : r.won && !replay ? (r.stars ?? 3) : 0) + (daily ? DAILY_BONUS : 0);
  const next           = { ...p, last: id, [id]: { ...g, best: Math.max(g.best, r.score), level, plays: g.plays + 1, stars: g.stars + earned } };
  if (daily) next.dailyDone = today;
  return { next, newBest, earned, daily };
}
