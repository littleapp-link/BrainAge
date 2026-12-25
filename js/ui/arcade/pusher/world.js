// 推銀機 physics (cannon-es): floor, a pusher whose top shelf carries coins until the back wall scrapes them off, side walls that stop
// short of the front (side holes lose coins), the front edge pays. Coins, gold coins, giant coins, prizes and Mystery Boxes are real bodies.
import { CANNON } from '../../../vendor/pusher-libs.js';
import { START } from './start.js';

                                                                     
                                                                                                                                      // fresh: just dropped, can still fall into the lucky pocket

// Sizes in world units (a coin is 1 across). Field: x −3.5…3.5, z −4.5 (back) … 4.5 (front edge), floor top at y = 0.
export const R = 0.34, T = 0.1, BACK = -4.5, PUSH_H = 0.9, HALF_W = 3;
export const FRONT = 2;
export const HOLE_Z = FRONT - 2.4; // side walls stop here: the last stretch of each side is an open hole
const PUSH_HALF_D = 2.6, PUSH_MID = -4.9, PUSH_AMP = 0.8, PERIOD = 2.6;
/** Physics runs 40 times a second (tuned: 102 pieces at about 5 ms a frame on a laptop); drawing interpolates between steps. */
export const STEP = 1 / 40;
const OMEGA = (2 * Math.PI) / PERIOD;
export const pusherZ = (t        )         => PUSH_MID + PUSH_AMP * Math.sin(OMEGA * t); // pusher centre; its front face is +PUSH_HALF_D
export const pusherFront = (t        )         => pusherZ(t) + PUSH_HALF_D;

                        
                                                                                     
                                                                                                        
                      
                                     
 

const KIND_CODE                       = { silver: 0, gold: 1, giant: 2, prize: 3, mystery: 4 };
const KINDS         = ['silver', 'gold', 'giant', 'prize', 'mystery'];

function box(w              , hx        , hy        , hz        , x        , y        , z        , mat                 ,
  type                  = CANNON.Body.STATIC)              {
  const b = new CANNON.Body({ mass: 0, type, material: mat, shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)) });
  b.position.set(x, y, z);
  w.addBody(b);
  return b;
}

const coinMat = new CANNON.Material('coin'), wallMat = new CANNON.Material('wall');

/** The coin shape. Edge-against-edge tests are skipped: flat discs touch face to face or face to rim, and those
 * tests were most of the physics time with a big pile (2× faster, no visible difference). */
// The physics hexagon's flat sides sit on the drawn round coin (corners reach 15% further), so coins drawn
// round never cut into each other; small gaps at the corners look natural.
const HEX = R / Math.cos(Math.PI / 6), OCT = (2 * R) / Math.cos(Math.PI / 8);
// The physics coin is also a bit thicker than the drawn one: under the pusher's pressure coins sink a few hundredths
// into each other, and the margin keeps that from showing.
const PHYS_T = T * 1.4;
const coinShape = ()                  => { const c = new CANNON.Cylinder(HEX, HEX, PHYS_T, 6); c.uniqueEdges = []; return c; };

/** How far a piece reaches from its centre (half its width). */
const reach = (k      )         => (k === 'giant' ? (2 * R) / Math.cos(Math.PI / 8) : k === 'mystery' ? 0.45 : k === 'prize' ? 0.42 : R / Math.cos(Math.PI / 6));

/** A new body for a piece (not yet in the world). */
function bodyFor(kind      )              {
  const b = new CANNON.Body({ mass: kind === 'giant' ? 6 : kind === 'mystery' ? 2 : kind === 'prize' ? 1.5 : 1, material: coinMat,
    linearDamping: 0.12, angularDamping: 0.45, sleepSpeedLimit: 0.2, sleepTimeLimit: 0.5 });
  if (kind === 'giant') b.addShape(new CANNON.Cylinder(OCT, OCT, 2 * PHYS_T, 8));
  else if (kind === 'prize') b.addShape(new CANNON.Box(new CANNON.Vec3(0.42, 0.3, 0.42)));
  else if (kind === 'mystery') b.addShape(new CANNON.Box(new CANNON.Vec3(0.45, 0.45, 0.45)));
  else b.addShape(coinShape()); // a hexagonal disc: close enough to a coin, and fast
  return b;
}

function add(m       , kind      , prize        , x        , y        , z        , rand              )        {
  const body = bodyFor(kind);
  body.position.set(x, y, z);
  body.quaternion.setFromEuler((rand() - 0.5) * 0.3, rand() * Math.PI, (rand() - 0.5) * 0.3);
  m.world.addBody(body);
  const p = { body, kind, prize, prev: body.position.clone(), prevQ: body.quaternion.clone() };
  m.pieces.push(p);
  return p;
}

/** An empty machine: walls, floor, pusher, physics settings. */
function shell()        {
  // a slight forward slope (z), as real machines have
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -20, 0.8), allowSleep: true });
  world.broadphase = new CANNON.SAPBroadphase(world);
  (world.solver                   ).iterations = 3;
  world.addContactMaterial(new CANNON.ContactMaterial(coinMat, wallMat, { friction: 0.12, restitution: 0.05 }));
  world.addContactMaterial(new CANNON.ContactMaterial(coinMat, coinMat, { friction: 0.5, restitution: 0.08 })); // coins grip each other and slide on the floor, so the pile moves as one
  box(world, HALF_W, 0.5, (FRONT - BACK) / 2, 0, -0.5, (FRONT + BACK) / 2, wallMat); // floor (thick, same reason)
  const sideD = (HOLE_Z - BACK) / 2 + 0.1;
  // walls are thick so coins under pressure can't tunnel through them between physics steps
  box(world, 0.6, 2, sideD, -HALF_W - 0.6, 2, (HOLE_Z + BACK) / 2 - 0.1, wallMat); // side walls stop at HOLE_Z
  box(world, 0.6, 2, sideD, HALF_W + 0.6, 2, (HOLE_Z + BACK) / 2 - 0.1, wallMat);
  box(world, HALF_W + 1.2, 1.5, 0.6, 0, PUSH_H + 0.05 + 1.5, BACK - 0.6, wallMat); // back wall above the pusher: scrapes the shelf
  const pusher = box(world, HALF_W - 0.04, PUSH_H / 2, PUSH_HALF_D, 0, PUSH_H / 2, pusherZ(0), wallMat, CANNON.Body.KINEMATIC);
  return { world, pusher, pieces: [], t: 0, wall: 0, guards: [], acc: 0 };
}

/** A machine filled from empty by simulation (used once by tools to make START; the game starts from START). */
export function fillWorld(rand               = Math.random)        {
  const m = shell();
  // owner: start light. One tight hexagonal layer from the pusher to the front edge (no stacks) and a half-full shelf, about 70 pieces;
  // the player's first drops build the pile up (it settles near 175 whatever the start)
  const gap = 2 * R + 0.06, row = gap * 0.87; // the start settles apart if corners touch
  for (let z = pusherFront(0) + R + 0.02, r = 0; z < FRONT - R * 0.6; z += row, r++)
    for (let x = -HALF_W + R + 0.02 + (r % 2) * gap / 2; x < HALF_W - R; x += gap)
      add(m, rand() < 0.05 ? 'gold' : 'silver', 0, x, 0.06, z, rand);
  for (let x = -HALF_W + R + 0.05; x < HALF_W - R; x += 2 * HEX + 0.02) for (let z = BACK + R + 0.05; z < pusherFront(0) - R; z += 2 * HEX + 0.02) if (rand() < 0.9) add(m, 'silver', 0, x, PUSH_H + 0.12, z, rand); // a nearly full shelf
  // a short second layer just behind the gold lip: the first few drops push these over (first win within about ten drops)
  for (let x = -HALF_W + 0.6; x < HALF_W - 0.5; x += 0.9) for (const z of [FRONT - 0.5, FRONT - 1.2]) if (rand() < 0.8) add(m, 'silver', 0, x + (rand() - 0.5) * 0.2, 0.2, z, rand);
  add(m, 'prize', Math.floor(rand() * 12), -1 + rand() * 2, 0.7, FRONT - 1.6, rand);
  for (let i = 0; i < 100; i++) m.world.step(STEP);
  m.t = 0;
  return m;
}

/** A new machine: a light, precomputed layout (one layer, half a shelf) that the player fills up. */
export function newWorld()        {
  return unpackWorld(START) ?? fillWorld();
}

/** Drop a piece from the chute at x (−1 left … 1 right) onto the pusher's shelf. */
export function drop(m       , x        , kind      , prize = 0, rand               = Math.random, y = 2.2)        {
  const span = HALF_W - (kind === 'giant' ? 1.1 : 0.55);
  const p = add(m, kind, prize, Math.max(-span, Math.min(span, x * HALF_W)), y, BACK + (kind === 'giant' ? 1.3 : 0.8) + rand() * 0.6, rand); // clear of the back wall
  p.body.velocity.set(0, -2, 0.4);
  if (kind === 'silver' || kind === 'gold') p.fresh = true;
  return p;
}

/** A shower of free coins from above (slot prizes; `from` = start height, high so they arrive as the reels stop): spread over the shelf, staggered in height so they don't overlap. */
export function shower(m       , n        , rand               = Math.random, from = 2.4)       {
  for (let i = 0; i < n; i++) {
    const p = add(m, rand() < 0.12 ? 'gold' : 'silver', 0, (rand() * 2 - 1) * (HALF_W - 0.5), from + i * 0.22, BACK + 0.7 + rand() * 1.4, rand); // onto the shelf, like dropped coins: worth the same
    p.body.velocity.set(0, -1, 0);
  }
}

/** 銀幣牆: close the side holes for `seconds`. */
export function raiseWall(m       , seconds        )       {
  m.wall = seconds;
  if (m.guards.length) return;
  const d = (FRONT - HOLE_Z) / 2 + 0.1;
  for (const s of [-1, 1]) m.guards.push(box(m.world, 0.6, 2, d, s * (HALF_W + 0.6), 2, (FRONT + HOLE_Z) / 2, wallMat));
}

/** 搖一搖: every piece on the field gets a small forward and sideways jolt. */
export function shakeField(m       , rand               = Math.random)       {
  for (const p of m.pieces) {
    if (p.body.position.y > PUSH_H * 0.8) continue; // the shelf is not shaken
    p.body.wakeUp();
    p.body.velocity.set((rand() - 0.5) * 1.2, 1.6 + rand() * 1.2, 1.2 + rand() * 1.4);
  }
}

                                                                                         

/** 幸運袋: a cup that slides along the back of the shelf, where dropped coins land. A coin that falls into it spins the slot. */
export const POCKET_Z = BACK + 1.1, POCKET_R = 0.36, POCKET_Y = PUSH_H + 0.35;
const POCKET_SWING = HALF_W - 0.8, POCKET_PERIOD = 3.4;
/** After a catch the pocket closes for this long, so even perfect aim gets at most one spin per few drops. */
export const POCKET_REST = 4;
export const pocketX = (t        )         => POCKET_SWING * Math.sin((t * 2 * Math.PI) / POCKET_PERIOD);

/** Advance by dt seconds in fixed steps (at most 3 per call, so a slow phone drops time instead of freezing). m.acc / STEP is the
 * fraction to interpolate drawing between each piece's prev pose and its body. */
export function step(m       , dt        )             {
  const ev             = { won: [], lost: [], hits: 0, lucky: [] };
  m.acc = Math.min(m.acc + dt, STEP * 3);
  while (m.acc >= STEP) {
    m.acc -= STEP;
    for (const p of m.pieces) { p.prev.copy(p.body.position); p.prevQ.copy(p.body.quaternion); }
    m.pusher.position.z = pusherZ(m.t);
    m.t += STEP;
    m.pusher.velocity.z = (pusherZ(m.t) - m.pusher.position.z) / STEP;
    m.world.step(STEP);
    // A pusher that can't be stopped can squeeze a coin into a wall faster than the solver resolves it: put such pieces back inside.
    for (const q of m.pieces) {
      const b = q.body, edge = HALF_W - reach(q.kind);
      if (Math.abs(b.position.x) > edge && (b.position.z < HOLE_Z || m.wall > 0) && b.position.y > -0.2 && b.position.z < FRONT) {
        b.position.x = Math.sign(b.position.x) * edge;
        if (b.velocity.x * Math.sign(b.position.x) > 0) b.velocity.x = 0;
      }
    }
    // the lucky pocket catches a fresh silver or gold coin falling through its mouth
    const px = pocketX(m.t);
    if (m.pocketWait && (m.pocketWait -= STEP) < 0) m.pocketWait = 0;
    for (const q of m.pieces) {
      if (!q.fresh) continue;
      const b = q.body.position;
      if (b.y < POCKET_Y - 0.05 || q.body.velocity.y > -1) { q.fresh = false; continue; } // below the mouth, or stopped on a coin: missed
      if (b.y < POCKET_Y + 0.25 && Math.abs(b.x - px) < POCKET_R && Math.abs(b.z - POCKET_Z) < POCKET_R + 0.1 && !m.pocketWait) { q.fresh = false; ev.lucky.push(q); m.pocketWait = POCKET_REST; }
    }
    if (m.wall > 0 && (m.wall -= STEP) <= 0) { for (const g of m.guards) m.world.removeBody(g); m.guards = []; m.wall = 0; }
  }
  for (const p of ev.lucky) m.world.removeBody(p.body);
  if (ev.lucky.length) m.pieces = m.pieces.filter((p) => !ev.lucky.includes(p));
  m.pieces = m.pieces.filter((p) => {
    const q = p.body.position;
    if (q.y > -0.8) return true;
    // over the front edge between the side walls pays; anything else fell into a side hole
    (q.z > FRONT - 0.3 && Math.abs(q.x) < HALF_W + 0.3 ? ev.won : ev.lost).push(p);
    m.world.removeBody(p.body);
    return false;
  });
  return ev;
}

/** Machine state as whole numbers for saving, and back (with checks). */
export function packWorld(m       )           {
  const out = [Math.round(m.t * 1000), Math.round(m.wall * 10), m.pieces.length];
  for (const p of m.pieces) {
    const { position: a, quaternion: q } = p.body;
    out.push(KIND_CODE[p.kind], p.prize, ...[a.x, a.y, a.z, q.x, q.y, q.z, q.w].map((v) => Math.round(v * 1000)));
  }
  return out;
}
export function unpackWorld(v         )               {
  if (!Array.isArray(v) || v.length < 3 || !v.every((n) => Number.isInteger(n) && Math.abs(n) < 1e9)) return null;
  const n = v            , count = n[2] ;
  if (count < 0 || count > 700 || n.length !== 3 + count * 9 || n[1]  < 0 || n[1]  > 600) return null; // wall: at most 60 s left
  for (let i = 0; i < count; i++) { // two pieces in one spot would make the physics crawl on every reload
    const a = 3 + i * 9;
    if (n.slice(a + 5, a + 9).every((k) => k === 0)) return null; // no rotation
    for (let j = i + 1; j < count; j++) {
      const b = 3 + j * 9;
      if (Math.abs(n[a + 2]  - n[b + 2] ) < 15 && Math.abs(n[a + 3]  - n[b + 3] ) < 15 && Math.abs(n[a + 4]  - n[b + 4] ) < 15) return null;
    }
  }
  const m = shell();
  m.t = n[0]  / 1000;
  for (let i = 0; i < count; i++) {
    const o = 3 + i * 9, kind = KINDS[n[o] ], prize = n[o + 1] ;
    if (!kind || prize < 0 || prize >= 12) return null;
    const [x, y, z, qx, qy, qz, qw] = n.slice(o + 2, o + 9).map((k) => k / 1000)                                                            ;
    if (Math.abs(x) > 6 || y < -1 || y > 16 || Math.abs(z) > 7) return null; // up to 16: slot showers start high above the machine
    const p = add(m, kind, prize, x, y, z, Math.random);
    p.body.quaternion.set(qx, qy, qz, qw);
    p.body.quaternion.normalize();
    p.prev.copy(p.body.position); p.prevQ.copy(p.body.quaternion);
  }
  if (n[1]  > 0) raiseWall(m, n[1]  / 10);
  m.pusher.position.z = pusherZ(m.t);
  return m;
}
