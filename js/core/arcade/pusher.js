// 推銀機 rules, after Coin Dozer: coins refill over time, XP and levels with rewards, power-ups (coin wall, shake, giant coin),
// prizes in sets, Mystery Box, stars → coins. Every count is a total that only grows (D-042), so merges and old codes are safe. Pure.
                                          

/** Coins for one star. Set at deploy time: site.config.json game.coinsPerStar, or the deploy workflow's coins_per_star input (tools/build.mjs). */
export const EXCHANGE = Number.parseInt('10', 10) || 20;
export const STARTER = 50; // first-visit coins: a new machine starts light (owner) and first pays out around drop 45, so 30 ran out first
export const REFILL_MS = 45_000; // one free coin every 45 s…
export const REFILL_CAP = 30; // …while the purse holds fewer than this (Coin Dozer's refill)

/** Power-ups: 0 coin wall (side holes closed for a while), 1 shake (the field jolts forward), 2 giant coin (the next drop is huge). */
export const POWERS = 3;
export const WALL_SECONDS = 20;
export const powersHeld = (pin                               , pout                               )           =>
  Array.from({ length: POWERS }, (_, i) => Math.max(0, (pin?.[i] ?? 0) - (pout?.[i] ?? 0)));

/** Coin values and XP: a coin over the front edge is worth its value in coins and XP; a prize gives XP only. */
export const COIN_VALUE = { silver: 1, gold: 5, giant: 10 }         ;
export const PRIZE_XP = 5;

/** XP needed to go from level n to n + 1: 30 at level 1, 10 more each level. */
export const levelNeed = (n        )         => 30 + 10 * (n - 1);
/** Level for a total XP, with progress inside the level. */
export function levelOf(xp        )                                                {
  let level = 1, rest = Math.max(0, Math.floor(xp));
  while (rest >= levelNeed(level)) { rest -= levelNeed(level); level++; }
  return { level, into: rest, need: levelNeed(level) };
}
/** Reaching a level pays coins and one power-up (wall, shake, giant in turn). */
export const levelReward = (level        )                                   => ({ coins: 2 + level, power: level % POWERS }); // trimmed with the lucky slot (D-050)

/** Free coins earned since the last refill time: one per REFILL_MS while below REFILL_CAP. Returns coins to add and the new refill time. */
export function refill(coins        , last                    , now        )                                {
  if (last === undefined || !Number.isFinite(last)) return { add: 0, last: now };
  // Clock moved back: pay nothing and keep the old time (at most one full refill ahead), so changing the clock can't farm coins.
  if (last > now) return { add: 0, last: Math.min(last, now + REFILL_MS * REFILL_CAP) };
  if (coins >= REFILL_CAP) return { add: 0, last: now };
  const ticks = Math.floor((now - last) / REFILL_MS), add = Math.min(ticks, REFILL_CAP - coins);
  return { add, last: add >= REFILL_CAP - coins ? now : last + ticks * REFILL_MS };
}
/** Milliseconds until the next free coin (0 when the purse is full enough). */
export const nextRefill = (coins        , last        , now        )         => (coins >= REFILL_CAP ? 0 : Math.max(0, REFILL_MS - (now - last)));

/** What a dropped piece is: mostly silver coins, sometimes gold, now and then a prize or a Mystery Box on the shelf. */
                                                            
export function dropKind(rand      )        {
  const r = rand();
  return r < 0.012 ? 'prize' : r < 0.02 ? 'mystery' : r < 0.06 ? 'gold' : 'silver';
}
/** A Mystery Box over the edge opens into coins, a power-up or a prize. */
                                                                                                          
export function openMystery(rand      )          {
  const r = rand();
  if (r < 0.45) return { kind: 'coins', n: 5 + Math.floor(rand() * 3) * 5 };
  if (r < 0.8) return { kind: 'power', power: Math.floor(rand() * POWERS) };
  return { kind: 'prize' };
}

/** Prizes: 12 in 3 sets of 4. A full set trades for SET_REWARD coins and one of each power-up. */
export const PRIZES = 12;
export const SET_SIZE = 4;
export const SET_REWARD = 40; // trimmed from 50 with the lucky slot (D-050), so even perfect aim pays back below 1
export const setOf = (p        )         => Math.floor(p / SET_SIZE);
export function held(pin                   , claimed                   )           {
  return Array.from({ length: PRIZES }, (_, i) => Math.max(0, (pin[i] ?? 0) - (claimed[setOf(i)] ?? 0)));
}
export const setReady = (pin                   , claimed                   , s        )          =>
  held(pin, claimed).slice(s * SET_SIZE, (s + 1) * SET_SIZE).every((n) => n > 0);

// ---- 幸運拉霸: a coin in the lucky pocket spins three reels. Honest odds: the reels show the result, no staged near-misses.
export const REEL = ['🪙', '⭐', '🎁', '💎']         ; // no 7s or casino symbols (owner's elderly players)
                     
                    
                                                                   
                                    
                     
                                    // a big shower and a giant coin
/** Win table (per spin): 65% nothing, 24% 2 coins, 6% 5 coins, 2.5% a power-up, 1.2% a prize, 0.4% jackpot of 15 coins. A spin is worth about
 * one coin on average, so aiming at the pocket adds excitement and swings, never a money machine (payback stays below 1 either way). */
export function spinSlot(rand              )                                                    {
  const r = rand();
  const same = (i        )                           => [i, i, i];
  if (r < 0.004) return { reels: same(3), win: { kind: 'jackpot', n: 15 } };
  if (r < 0.016) return { reels: same(2), win: { kind: 'prize' } };
  if (r < 0.041) return { reels: same(1), win: { kind: 'power', power: Math.floor(rand() * POWERS) } };
  if (r < 0.11) return { reels: [0, 0, 0], win: { kind: 'shower', n: 5 } };
  if (r < 0.35) { const odd = Math.floor(rand() * 3)             ; const reels                           = [0, 0, 0]; reels[odd] = 1 + Math.floor(rand() * 3); return { reels, win: { kind: 'shower', n: 2 } }; } // two 🪙 pay a small shower
  // nothing: reels that are not three of a kind and hold at most one 🪙
  const a = 1 + Math.floor(rand() * 3), b = Math.floor(rand() * 4), c0 = 1 + Math.floor(rand() * 3);
  const c = a === c0 && (b === a) ? (c0 % 3) + 1 : c0;
  return { reels: [a, b, c], win: { kind: 'none' } };
}
