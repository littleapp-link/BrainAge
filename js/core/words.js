// Word games: colour-and-word (Stroop) rounds and idiom blanks. Pure; pass `rand` for repeatable tests.
                                        
                                         
import { shuffle } from './puzzles.js';
import { IDIOMS } from '../content/idioms.js';

const int = (rand      , n        )         => Math.floor(rand() * n);

/** Four inks that stay apart for most colour-blind players (Okabe-Ito). The words are looked up as ink.<name>. */
export const INKS = ['blue', 'orange', 'green', 'purple']         ;
export const STROOP_ROUNDS = 10;
                                                     

/** Easy: the word matches its colour. Normal: half do not. Hard: none do. */
export const stroopRounds = (level       , rand       = Math.random)           =>
  Array.from({ length: STROOP_ROUNDS }, () => {
    const word = int(rand, INKS.length);
    const clash = level === 2 || (level === 1 && rand() < 0.5);
    return { word, ink: clash ? (word + 1 + int(rand, INKS.length - 1)) % INKS.length : word };
  });

export const IDIOM_ROUNDS = 8;
export const IDIOM_OPTIONS = [3, 4, 6]         ;
export const BLANK = '＿';
                                                                          

/** An idiom with one character missing, and choices that never make another real idiom. */
export function idiomRounds(level       , rand       = Math.random, count = IDIOM_ROUNDS)          {
  const all = new Set(IDIOMS);
  const chars = [...new Set(IDIOMS.join(''))];
  return shuffle(IDIOMS, rand).slice(0, count).map((idiom) => {
    const at = int(rand, 4);
    const right = idiom[at] ;
    const wrong           = [];
    for (const c of shuffle(chars, rand)) {
      if (wrong.length === IDIOM_OPTIONS[level] - 1) break;
      if (c !== right && !all.has(idiom.slice(0, at) + c + idiom.slice(at + 1))) wrong.push(c);
    }
    const options = shuffle([right, ...wrong], rand);
    return { text: idiom.slice(0, at) + BLANK + idiom.slice(at + 1), options, answer: options.indexOf(right) };
  });
}
