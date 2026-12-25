// 推銀機 3D drawing (three.js): chrome and gold coins with reeded edges, soft contact shadows, a carnival machine (lit marquee with chasing
// bulbs, gold rails, patterned floor and pusher), prize capsules and gift-wrapped Mystery Boxes; interpolates between physics steps.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshMatcapMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SphereGeometry,
  SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer,
} from '../../../vendor/pusher-libs.js';
import { t } from '../../../i18n/index.js';
import { setOf } from '../../../core/arcade/pusher.js';
import { BACK, FRONT, HALF_W, HOLE_Z, POCKET_R, POCKET_Y, POCKET_Z, PUSH_H, R, STEP, T, pocketX, pusherZ,                        } from './world.js';

const PRIZE_ICON = ['🐥', '🐼', '🐱', '🐶', '🍓', '🍉', '🍑', '🍇', '🚗', '🚀', '⛵', '🚂'];
const SET_COLOUR = ['#ff6fa8', '#36c46a', '#3b8cff']; // animals, fruit, vehicles: capsule colours match the prize sheet

function canvasTex(w        , draw                                                             , hgt = w)                {
  const c = document.createElement('canvas');
  c.width = w; c.height = hgt;
  draw(c.getContext('2d') , w, hgt);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}
/** A studio matcap for polished metal: bright sky above a dark horizon line, warm floor reflection below, a hot highlight top-left. */
const metal = (sky        , sky2        , horizon        , ground        , ground2        )                => canvasTex(256, (g, s) => {
  g.beginPath(); g.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); g.clip();
  const v = g.createLinearGradient(0, 0, 0, s);
  v.addColorStop(0, sky); v.addColorStop(0.42, sky2); v.addColorStop(0.5, horizon); v.addColorStop(0.56, horizon); v.addColorStop(0.62, ground); v.addColorStop(1, ground2);
  g.fillStyle = v; g.fillRect(0, 0, s, s);
  const hot = g.createRadialGradient(s * 0.32, s * 0.26, 0, s * 0.32, s * 0.26, s * 0.22);
  hot.addColorStop(0, 'rgba(255,255,255,1)'); hot.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hot; g.fillRect(0, 0, s, s);
  const rim = g.createRadialGradient(s / 2, s / 2, s * 0.36, s / 2, s / 2, s / 2);
  rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = rim; g.fillRect(0, 0, s, s);
});
const CHROME = ()                => metal('#ffffff', '#e9f3fc', '#a0acb8', '#b8c1c9', '#f0f3f6');
const GOLD = ()                => metal('#fffbe6', '#ffd65a', '#a8700e', '#d0921a', '#ffd04a');

/** Five-pointed star path. */
function star(g                          , x        , y        , r        )       {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath();
}
/** A struck coin face (grey levels multiply the metal): raised rim with milling, sunk field, embossed mark with a lit top edge. */
const face = (mark        )                => canvasTex(256, (g, s) => {
  const c = s / 2;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#e4e4e4'; g.beginPath(); g.arc(c, c, s * 0.4, 0, Math.PI * 2); g.fill(); // sunk field
  g.strokeStyle = '#9a9a9a'; g.lineWidth = s * 0.012; g.beginPath(); g.arc(c, c, s * 0.4, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(c, c + 1.5, s * 0.4, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
  g.strokeStyle = '#bdbdbd'; g.lineWidth = s * 0.008;
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * s * 0.43, c + Math.sin(a) * s * 0.43); g.lineTo(c + Math.cos(a) * s * 0.48, c + Math.sin(a) * s * 0.48); g.stroke(); }
  const emboss = (fill        , dx        , dy        )       => {
    g.fillStyle = fill;
    if (mark === '★') { star(g, c + dx, c + dy, s * 0.25); g.fill(); return; }
    g.font = `900 ${s * (mark.length > 1 ? 0.3 : 0.42)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(mark, c + dx, c + dy + s * 0.02);
  };
  emboss('#7d7d7d', 3, 4); emboss('#ffffff', -1.5, -1.5); emboss('#ececec', 0, 0);
});
/** Reeded coin edge. */
const edge = ()                => canvasTex(512, (g, w, hh) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, hh);
  g.fillStyle = '#a8a8a8'; for (let i = 0; i < 64; i++) g.fillRect((i * w) / 64, 0, w / 160, hh);
}, 16);

                       
                                                     
                                     
                       
                                                      
                     
                                                                     
                                                              
                                                                                                      
                                        
                  
 

/** Camera: high and in front, looking down the field; H_FOV is the width it sees (degrees). */
const CAM_Y = 10.2, CAM_Z = 6.6, LOOK_Z = -2.8, H_FOV = 34; // wide enough to see both side holes on a 390 px phone

export function makeView(canvas                   )       {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  scene.background = canvasTex(4, (g, w, hh) => { const v = g.createLinearGradient(0, 0, 0, hh); v.addColorStop(0, '#ff8fb8'); v.addColorStop(1, '#5b2391'); g.fillStyle = v; g.fillRect(0, 0, w, hh); }, 256);
  const camera = new PerspectiveCamera(38, 0.7, 0.1, 100);
  camera.position.set(0, CAM_Y, CAM_Z);
  camera.lookAt(0, 0, LOOK_Z);
  scene.add(new HemisphereLight('#fff6e8', '#4a2470', 1.9));
  const sun = new DirectionalLight('#ffffff', 1.1);
  sun.position.set(-3, 9, 6);
  scene.add(sun);

  const lam = (color        )                      => new MeshLambertMaterial({ color });
  const goldMetal = new MeshMatcapMaterial({ matcap: GOLD() }), chrome = new MeshMatcapMaterial({ matcap: CHROME() });
  const box = (w        , hh        , d        , x        , y        , z        , mat                                                                                                             , parent                = scene)       => {
    const mesh = new Mesh(new BoxGeometry(w, hh, d), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const rail = (len        , r        , x        , y        , z        , along           , mat                    )       => {
    const mesh = new Mesh(new CylinderGeometry(r, r, len, 16), mat);
    mesh.position.set(x, y, z);
    if (along === 'z') mesh.rotation.x = Math.PI / 2; else mesh.rotation.z = Math.PI / 2;
    scene.add(mesh);
    return mesh;
  };

  // ---- the play field: carnival floor with sunburst rays toward the edge and gold lane dots, darker at the back
  const floorTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#5b2a8c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 18; i++) {
      const a0 = Math.PI + (i / 18) * Math.PI, a1 = a0 + Math.PI / 36;
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,170,230,.09)';
      g.beginPath(); g.moveTo(s / 2, s * 1.05); g.arc(s / 2, s * 1.05, s * 1.3, a0, a1 + Math.PI / 36); g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(255,214,90,.5)';
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if ((r + c) % 2 === 0) { g.beginPath(); g.arc((c + 0.5) * s / 9, (r + 0.5) * s / 9, s * 0.008, 0, 7); g.fill(); }
    const back = g.createLinearGradient(0, 0, 0, s); back.addColorStop(0, 'rgba(20,0,40,.45)'); back.addColorStop(0.5, 'rgba(20,0,40,0)');
    g.fillStyle = back; g.fillRect(0, 0, s, s);
    const sides = g.createLinearGradient(0, 0, s, 0); sides.addColorStop(0, 'rgba(20,0,40,.35)'); sides.addColorStop(0.12, 'rgba(20,0,40,0)'); sides.addColorStop(0.88, 'rgba(20,0,40,0)'); sides.addColorStop(1, 'rgba(20,0,40,.35)');
    g.fillStyle = sides; g.fillRect(0, 0, s, s);
  });
  box(HALF_W * 2, 0.5, FRONT - BACK, 0, -0.25, (FRONT + BACK) / 2, new MeshLambertMaterial({ map: floorTex }));
  // gold side walls with chrome rails on top; dark side holes with a red edge; the coin-wall guards
  for (const s of [-1, 1]) {
    box(0.2, 1.4, HOLE_Z - BACK + 0.2, s * (HALF_W + 0.1), 0.7, (HOLE_Z + BACK) / 2, goldMetal);
    rail(HOLE_Z - BACK + 0.2, 0.13, s * (HALF_W + 0.1), 1.45, (HOLE_Z + BACK) / 2, 'z', chrome);
    box(0.9, 0.02, FRONT - HOLE_Z + 0.6, s * (HALF_W + 0.45), -0.02, (FRONT + HOLE_Z) / 2 + 0.3, new MeshBasicMaterial({ color: '#12081c' }));
    box(0.07, 0.05, FRONT - HOLE_Z + 0.6, s * (HALF_W + 0.03), 0.01, (FRONT + HOLE_Z) / 2 + 0.3, new MeshBasicMaterial({ color: '#ff4d5a' }));
  }
  const guardMat = new MeshBasicMaterial({ color: '#3b8cff', transparent: true, opacity: 0.55 });
  const guards = [-1, 1].map((s) => box(0.2, 1.4, FRONT - HOLE_Z + 0.2, s * (HALF_W + 0.1), 0.7, (FRONT + HOLE_Z) / 2, guardMat));
  // front lip: a chrome rail with a gold band and bulbs
  box(HALF_W * 2 + 0.4, 0.1, 0.3, 0, 0.0, FRONT + 0.12, goldMetal);
  rail(HALF_W * 2 + 0.4, 0.07, 0, 0.08, FRONT + 0.26, 'x', chrome);
  box(HALF_W * 2 + 3, 0.1, 3, 0, -1.2, FRONT + 1.6, lam('#3a1a52')); // the win tray below

  // ---- marquee: a lit sign tilted toward the player, with chasing bulbs and gold columns
  const sign = new Group();
  sign.position.set(0, PUSH_H + 0.95, BACK - 0.2);
  sign.rotation.x = -0.42;
  scene.add(sign);
  const SIGN_W = HALF_W * 2 + 0.5, SIGN_H = 1.55; // a low marquee: shows the shelf's back, doesn't crowd the coins
  const signTex = canvasTex(1024, (g, w, hh) => {
    const bg = g.createLinearGradient(0, 0, 0, hh); bg.addColorStop(0, '#ff3d7f'); bg.addColorStop(1, '#8a1fc7');
    g.fillStyle = bg; g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(255,255,255,.08)'; // sunburst behind the title
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, hh * 0.5); g.arc(w / 2, hh * 0.5, w, a, a + Math.PI / 24); g.closePath(); g.fill(); }
    g.lineWidth = 12; g.strokeStyle = '#ffd34d'; g.strokeRect(22, 22, w - 44, hh - 44);
    g.lineWidth = 4; g.strokeStyle = '#fff3b0'; g.strokeRect(38, 38, w - 76, hh - 76);
    const title = t('arc.pusher');
    g.font = `900 ${hh * 0.6}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#4a0f6e'; g.strokeText(title, w / 2, hh * 0.5);
    const tg = g.createLinearGradient(0, hh * 0.3, 0, hh * 0.7); tg.addColorStop(0, '#fffbe0'); tg.addColorStop(0.45, '#ffd34d'); tg.addColorStop(1, '#e88a00');
    g.fillStyle = tg; g.fillText(title, w / 2, hh * 0.5);
    g.fillStyle = '#ffe78a'; for (const [x, y, r] of [[0.16, 0.5, 30], [0.84, 0.5, 30], [0.08, 0.5, 16], [0.92, 0.5, 16]]         ) { star(g, w * x, hh * y, r); g.fill(); }
  }, 256);
  box(SIGN_W, SIGN_H, 0.25, 0, 0, 0, [goldMetal, goldMetal, goldMetal, goldMetal, new MeshBasicMaterial({ map: signTex })                                  , goldMetal], sign);
  const bulbOn = new MeshBasicMaterial({ color: '#fff6c2' }), bulbOff = new MeshBasicMaterial({ color: '#c77dff' });
  const glowTex0 = canvasTex(64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,240,170,.9)'); r.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  const glowMat = new MeshBasicMaterial({ map: glowTex0, transparent: true, depthWrite: false });
  const bulbs         = [], glows         = [];
  const bulbGeo = new CircleGeometry(0.075, 12), glowGeo = new PlaneGeometry(0.42, 0.42);
  const ring                     = [];
  for (let i = 0; i <= 14; i++) { ring.push([-SIGN_W / 2 + 0.16 + (i * (SIGN_W - 0.32)) / 14, SIGN_H / 2 - 0.13]); ring.push([-SIGN_W / 2 + 0.16 + (i * (SIGN_W - 0.32)) / 14, -SIGN_H / 2 + 0.13]); }
  for (let i = 1; i < 3; i++) { ring.push([-SIGN_W / 2 + 0.13, -SIGN_H / 2 + 0.13 + (i * (SIGN_H - 0.26)) / 3]); ring.push([SIGN_W / 2 - 0.13, -SIGN_H / 2 + 0.13 + (i * (SIGN_H - 0.26)) / 3]); }
  for (const [x, y] of ring) {
    const b = new Mesh(bulbGeo, bulbOff); b.position.set(x, y, 0.14); sign.add(b); bulbs.push(b);
    const gl = new Mesh(glowGeo, glowMat); gl.position.set(x, y, 0.135); sign.add(gl); glows.push(gl);
  }
  for (const s of [-1, 1]) { // gold columns with chrome caps beside the sign
    const col = new Mesh(new CylinderGeometry(0.2, 0.24, 2.4, 20), goldMetal); col.position.set(s * (HALF_W + 0.35), PUSH_H + 0.5, BACK + 0.1); scene.add(col);
    const cap = new Mesh(new SphereGeometry(0.28, 20, 12), chrome); cap.position.set(s * (HALF_W + 0.35), PUSH_H + 1.8, BACK + 0.1); scene.add(cap);
  }

  // ---- pusher: chrome tread plate on top, hazard stripes and a gold bar on the face
  const tread = canvasTex(256, (g, s) => {
    g.fillStyle = '#6a5a86'; g.fillRect(0, 0, s, s); // dark steel-purple, so silver coins on the shelf stand out
    g.fillStyle = '#9b8bb8';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.save(); g.translate((x + 0.5 + (y % 2) * 0.5) * s / 8, (y + 0.5) * s / 8); g.rotate(y % 2 ? 0.8 : -0.8); g.fillRect(-s / 40, -s / 90, s / 20, s / 45); g.restore(); }
  });
  const treadMat = new MeshMatcapMaterial({ matcap: CHROME(), map: tread });
  const pusher = new Group();
  scene.add(pusher);
  box(HALF_W * 2 - 0.08, PUSH_H, 5.2, 0, PUSH_H / 2, 0, [chrome, chrome, treadMat, chrome, chrome, chrome], pusher);
  const stripe = canvasTex(256, (g, w, hh) => { g.fillStyle = '#ffc61a'; g.fillRect(0, 0, w, hh); g.fillStyle = '#2a1440'; for (let i = -hh; i < w + hh; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 20, 0); g.lineTo(i + 20 - hh, hh); g.lineTo(i - hh, hh); g.fill(); } }, 32);
  const face0 = new Mesh(new PlaneGeometry(HALF_W * 2 - 0.08, PUSH_H * 0.55), new MeshBasicMaterial({ map: stripe }));
  face0.position.set(0, PUSH_H * 0.42, 2.6 + 0.006);
  pusher.add(face0);
  box(HALF_W * 2 - 0.04, 0.1, 0.12, 0, PUSH_H - 0.02, 2.58, goldMetal, pusher);

  // ---- 幸運袋: a glowing gold ring with a dark mouth and a 「幸運」 tag, sliding on a chrome rail at the back of the shelf
  rail(HALF_W * 2, 0.05, 0, POCKET_Y + 0.02, POCKET_Z - POCKET_R - 0.12, 'x', chrome);
  const pocket = new Group();
  scene.add(pocket);
  const mouth = new Mesh(new CircleGeometry(POCKET_R, 28), new MeshBasicMaterial({ color: '#1a0630' }));
  mouth.rotation.x = -Math.PI / 2; pocket.add(mouth);
  const halo = new Mesh(new PlaneGeometry(POCKET_R * 4.2, POCKET_R * 4.2), new MeshBasicMaterial({ map: glowTex0, transparent: true, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -0.01; pocket.add(halo);
  const lip = new Mesh(new TorusGeometry(POCKET_R, 0.07, 10, 32), goldMetal); lip.rotation.x = Math.PI / 2; pocket.add(lip);
  const tagTex = canvasTex(256, (g, w, hh) => {
    g.fillStyle = '#ff3d7f'; g.beginPath(); g.roundRect(4, 4, w - 8, hh - 8, hh / 2 - 4); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#ffd34d'; g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 ${hh * 0.62}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('pz.lucky'), w / 2, hh / 2 + 3);
  }, 96);
  const tag = new Mesh(new PlaneGeometry(1.3, 0.5), new MeshBasicMaterial({ map: tagTex, transparent: true }));
  tag.position.set(0, 0.5, -POCKET_R - 0.08); tag.rotation.x = -0.5; pocket.add(tag);
  let pocketFlash = 0;

  // ---- coins (instanced) with soft contact shadows, and the other pieces
  const edgeTex = edge();
  const silverSide = new MeshMatcapMaterial({ matcap: CHROME(), map: edgeTex });
  const silverFace = new MeshMatcapMaterial({ matcap: CHROME(), map: face('★') });
  const goldSide = new MeshMatcapMaterial({ matcap: GOLD(), map: edgeTex });
  const goldFace = new MeshMatcapMaterial({ matcap: GOLD(), map: face('5') });
  const coinGeo = new CylinderGeometry(R, R, T, 32);
  const MAX = 600, MAX_GOLD = 80, MAX_SHADOW = 720;
  const silver = new InstancedMesh(coinGeo, [silverSide, silverFace, silverFace], MAX);
  const goldCoins = new InstancedMesh(coinGeo, [goldSide, goldFace, goldFace], MAX_GOLD);
  const blob = canvasTex(64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(18,0,36,.55)'); r.addColorStop(0.6, 'rgba(18,0,36,.3)'); r.addColorStop(1, 'rgba(18,0,36,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  const shadowGeo = new PlaneGeometry(1, 1); shadowGeo.rotateX(-Math.PI / 2);
  const shadows = new InstancedMesh(shadowGeo, new MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }), MAX_SHADOW);
  shadows.renderOrder = -1;
  for (const im of [silver, goldCoins, shadows]) { im.instanceMatrix.setUsage(DynamicDrawUsage); im.count = 0; scene.add(im); }
  const giantGeo = new CylinderGeometry(2 * R, 2 * R, 2 * T, 40), giantFace = new MeshMatcapMaterial({ matcap: GOLD(), map: face('大') });
  // prize capsule: coloured base, clear dome, the toy inside facing the player (squashed to match its physics box)
  const prizeTex = PRIZE_ICON.map((icon) => canvasTex(128, (g, s) => { g.font = `${s * 0.78}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, s / 2, s / 2 + 6); }));
  const setMat = SET_COLOUR.map((c) => new MeshLambertMaterial({ color: c }));
  const dome = new MeshMatcapMaterial({ matcap: CHROME(), transparent: true, opacity: 0.28, depthWrite: false });
  const lower = new SphereGeometry(0.42, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), upper = new SphereGeometry(0.42, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const band = new TorusGeometry(0.42, 0.035, 8, 32);
  const capsule = (prize        )        => {
    const g = new Group();
    g.add(new Mesh(lower, setMat[setOf(prize)] ));
    const ringMesh = new Mesh(band, goldMetal); ringMesh.rotation.x = Math.PI / 2; g.add(ringMesh);
    const toy = new Mesh(new PlaneGeometry(0.9, 0.9), new MeshBasicMaterial({ map: prizeTex[prize] , transparent: true }));
    toy.position.set(0, 0.42, 0.06); toy.rotation.x = -0.7; toy.scale.y = 1 / 0.72; toy.renderOrder = 3; g.add(toy); // the toy pops out of the dome
    const d = new Mesh(upper, dome); d.renderOrder = 2; g.add(d);
    g.scale.set(1, 0.72, 1);
    return g;
  };
  // Mystery Box: purple gift with a gold ribbon and bow, "?" on every side
  const mysteryTex = canvasTex(128, (g, s) => {
    const v = g.createLinearGradient(0, 0, s, s); v.addColorStop(0, '#a35cff'); v.addColorStop(1, '#5b1fb0'); g.fillStyle = v; g.fillRect(0, 0, s, s);
    g.fillStyle = '#ffffff'; g.font = `900 ${s * 0.46}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('?', s * 0.27, s * 0.27); g.fillText('?', s * 0.73, s * 0.73);
  });
  const giftMat = new MeshLambertMaterial({ map: mysteryTex });
  const giftGeo = new BoxGeometry(0.9, 0.9, 0.9), ribbonA = new BoxGeometry(0.93, 0.93, 0.18), ribbonB = new BoxGeometry(0.18, 0.93, 0.93), loop = new TorusGeometry(0.15, 0.05, 8, 20);
  const gift = ()        => {
    const g = new Group();
    g.add(new Mesh(giftGeo, giftMat), new Mesh(ribbonA, goldMetal), new Mesh(ribbonB, goldMetal));
    for (const s of [-1, 1]) { const l = new Mesh(loop, goldMetal); l.position.set(s * 0.13, 0.52, 0); l.rotation.set(0, Math.PI / 2, s * 0.6); g.add(l); }
    return g;
  };
  const own = new Map                     (); // meshes of non-coin pieces

  const meshFor = (p       )               => {
    let mesh = own.get(p);
    if (mesh) return mesh;
    if (p.kind === 'giant') mesh = new Mesh(giantGeo, [goldSide, giantFace, giantFace]);
    else if (p.kind === 'prize') mesh = capsule(p.prize);
    else mesh = gift();
    own.set(p, mesh);
    scene.add(mesh);
    return mesh;
  };
  const SHADOW_SIZE                                = { silver: 2.5 * R, gold: 2.5 * R, giant: 5 * R, prize: 1.15, mystery: 1.3 };

  const mtx = new Matrix4(), pos = new Vector3(), quat = new Quaternion(), qa = new Quaternion(), one = new Vector3(1, 1, 1), flat = new Quaternion(), sc = new Vector3(), size = new Vector3(), fwd = new Vector3(), yAxis = new Vector3(0, 1, 0);
  let width = 1, height = 1;

  return {
    renderer, camera,
    resize(w, h) {
      width = w; height = h;
      renderer.setSize(w, h, false);
      // keep the field edge to edge whatever the screen shape: fix the horizontal view, work out the vertical one
      camera.aspect = w / h;
      // on a short screen, keep enough height to see from the sign to the gold front edge (the goal): the sides widen instead
      camera.fov = Math.max(44, (2 * Math.atan(Math.tan((H_FOV * Math.PI) / 360) / camera.aspect) * 180) / Math.PI);
      camera.updateProjectionMatrix();
    },
    draw(m) {
      const a = Math.min(1, m.acc / STEP), pz = pusherZ(m.t - STEP + a * STEP);
      pusher.position.z = pz;
      for (const g of guards) g.visible = m.wall > 0;
      pocket.position.set(pocketX(m.t - STEP + a * STEP), POCKET_Y, POCKET_Z);
      if (pocketFlash > 0) pocketFlash -= 1 / 60;
      const pulse = pocketFlash > 0 ? 1.8 : 1 + 0.12 * Math.sin(m.t * 6);
      halo.scale.set(pulse, pulse, 1);
      pocket.visible = !m.pocketWait || pocketFlash > 0; // the whole pocket steps away while it rests, so it never looks hittable then
      // chasing bulbs: every third bulb lit, stepping along; all lit while the coin wall is up
      const phase = Math.floor(m.t / 0.22) % 3;
      bulbs.forEach((b, i) => { const on = m.wall > 0 || i % 3 === phase; b.material = on ? bulbOn : bulbOff; glows[i] .visible = on; });
      let ns = 0, ng = 0, nsh = 0;
      const seen = new Set       ();
      const shelfBack = pz - 2.6, shelfFront = pz + 2.6;
      for (const p of m.pieces) {
        const b = p.body;
        pos.set(p.prev.x + (b.position.x - p.prev.x) * a, p.prev.y + (b.position.y - p.prev.y) * a, p.prev.z + (b.position.z - p.prev.z) * a);
        quat.set(p.prevQ.x, p.prevQ.y, p.prevQ.z, p.prevQ.w).slerp(qa.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), a);
        if (p.kind === 'silver' && ns < MAX) silver.setMatrixAt(ns++, mtx.compose(pos, quat, one));
        else if (p.kind === 'gold' && ng < MAX_GOLD) goldCoins.setMatrixAt(ng++, mtx.compose(pos, quat, one));
        else if (p.kind !== 'silver' && p.kind !== 'gold') {
          const mesh = meshFor(p); mesh.position.copy(pos);
          if (p.kind === 'prize') { // capsules stay upright (turn only), so the toy always shows and a tipped capsule never reads as a ring
            fwd.set(0, 0, 1).applyQuaternion(quat); mesh.quaternion.setFromAxisAngle(yAxis, Math.atan2(fwd.x, fwd.z)); mesh.position.y = Math.max(pos.y, 0.3);
          } else mesh.quaternion.copy(quat);
          seen.add(p);
        }
        // contact shadow on whatever it sits above (shelf or floor), fading in size as it rises
        const onShelf = pos.z > shelfBack && pos.z < shelfFront && pos.y > PUSH_H - 0.1;
        const ground = onShelf ? PUSH_H : 0, up = pos.y - ground;
        if (nsh < MAX_SHADOW && up > -0.05 && up < 2 && Math.abs(pos.x) < HALF_W && pos.z < FRONT) {
          const s = SHADOW_SIZE[p.kind] * (1 + up * 0.35);
          shadows.setMatrixAt(nsh++, mtx.compose(sc.set(pos.x, ground + 0.004, pos.z + 0.04), flat, size.set(s, 1, s)));
        }
      }
      silver.count = ns; goldCoins.count = ng; shadows.count = nsh;
      for (const im of [silver, goldCoins, shadows]) im.instanceMatrix.needsUpdate = true;
      for (const [p, mesh] of own) if (!seen.has(p)) { scene.remove(mesh); own.delete(p); }
      renderer.render(scene, camera);
    },
    toScreen(x, y, z) {
      const v = new Vector3(x, y, z).project(camera);
      return [((v.x + 1) / 2) * width, ((1 - v.y) / 2) * height];
    },
    dropX(px) {
      // the chute runs along the back of the shelf: map the tap's x across the shelf's width as seen on screen
      const [l] = this.toScreen(-HALF_W, PUSH_H, BACK + 1);
      const [r] = this.toScreen(HALF_W, PUSH_H, BACK + 1);
      return Math.max(-1, Math.min(1, ((px - l) / (r - l)) * 2 - 1));
    },
    luckyFlash() { pocketFlash = 0.5; },
    dispose() { renderer.dispose(); },
  };
}
