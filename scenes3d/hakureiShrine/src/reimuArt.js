import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 * Reimu Hakurei — hand-placed pixel art
 *
 * Design cues taken from her standard Touhou look:
 *   dark brown hair, a very large red hair bow, red eyes,
 *   yellow ascot, red vest over a white blouse, red skirt with a white
 *   hem, detached white sleeves with red ribbons, white hair tubes,
 *   white socks and red shoes.
 *
 * 4 columns × 3 rows, 64 px per cel:
 *  0 idle A        1 idle B        2 sweep wind-up  3 sweep stroke
 *  4 sweep low     5 sweep return  6 pause          7 jump crouch
 *  8 leap          9 descend      10 landing       11 blink
 * ------------------------------------------------------------------ */

export const CELL = 64;
export const COLS = 4;
export const ROWS = 3;

const INK = '#392d34';
const HAIR = '#4c3532';
const HAIR_DARK = '#352729';
const SKIN = '#f0cbaa';
const SKIN_SHADE = '#d4a381';
const SKIN_LIGHT = '#fae0c4';
const WHITE = '#f2e9d6';
const WHITE_SHADE = '#d5c9b2';
const ASCOT_LIGHT = '#f0d17f';
const ASCOT_DARK = '#9d7538';
const SHOE = '#8b343b';
const SHOE_LIGHT = '#b34c4f';
const STRAW = '#d1b071';
const STRAW_LIGHT = '#ead195';
const STRAW_SHADE = '#a68553';
const BROOM_LIGHT = '#b28a61';

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlinedRect(ctx, x, y, w, h, fill, outline = INK) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, outline);
  rect(ctx, x, y, w, h, fill);
}

function line(ctx, x0, y0, x1, y1, color, width = 1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  const half = Math.floor(width / 2);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps);
    const y = Math.round(y0 + (dy * i) / steps);
    ctx.fillRect(x - half, y - half, width, width);
  }
}

function trapezoid(ctx, cx, top, bottom, topW, bottomW, fill) {
  const h = Math.max(1, bottom - top);
  for (let i = 0; i <= h; i++) {
    const w = topW + ((bottomW - topW) * i) / h;
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(cx - w / 2), top + i, Math.round(w), 1);
  }
}

function outlinedTrapezoid(ctx, cx, top, bottom, topW, bottomW, fill, outline = INK) {
  const h = Math.max(1, bottom - top);
  for (let i = 0; i <= h; i++) {
    const w = topW + ((bottomW - topW) * i) / h;
    rect(ctx, cx - w / 2 - 1, top - 1 + i, w + 2, 1, outline);
  }
  rect(ctx, cx - topW / 2 - 1, top - 1, topW + 2, 1, outline);
  rect(ctx, cx - bottomW / 2 - 1, bottom, bottomW + 2, 1, outline);
  trapezoid(ctx, cx, top, bottom, topW, bottomW, fill);
}

function drawBackHair(ctx, cx, headY, pose) {
  const shift = pose.lean || 0;
  const sway = pose.hairSway || 0;
  // A softly rounded curtain of long hair, mostly hidden by the body.
  const top = headY - 5;
  const bottom = headY + 17;
  for (let yy = top; yy <= bottom; yy++) {
    const t = (yy - top) / (bottom - top);
    const width = 22 + Math.sin(t * Math.PI) * 6 - t * 9;
    const offset = shift + sway * t * 0.5;
    rect(ctx, cx - width / 2 + offset - 1, yy, width + 2, 1, INK);
    rect(ctx, cx - width / 2 + offset, yy, width, 1, yy < top + 6 ? HAIR : HAIR_DARK);
  }
  // Ragged tips peeking out from behind the sleeves.
  for (let i = 0; i < 4; i++) {
    const x = cx - 10 + i * 7 + shift;
    rect(ctx, x, headY + 14, 2, 5 + (i % 2) * 2, i % 2 ? HAIR_DARK : HAIR);
  }
}

// The rows start at the centre seam. Mirror each coloured pixel horizontally
// so that the knot stays centred on the bangs in all twelve poses.
const palette = {
  '#': '#2b1d30', d: '#362436', h: '#503342', m: '#754451', l: '#aa6660',
  r: '#ce2038', a: '#8c1933', b: '#ff5651', w: '#fff8e6', g: '#cbbfd0',
  s: '#ffddbb', t: '#efae8f', p: '#f78b82', e: '#922538', o: '#f55537',
};
function mirror(ctx, cx, y, rows) {
  rows.forEach((row, j) => {
    for (let i=0; i<row.length; i++) {
      const color=palette[row[i]];
      if (!color) continue;
      rect(ctx,cx+i,y+j,1,1,color);
      rect(ctx,cx-i-1,y+j,1,1,color);
    }
  });
}

function drawBowLoops(ctx, cx, headY, pose) {
  mirror(ctx,cx+pose.lean,headY-18+Math.sign(pose.bowDy),[
    '.............####',
    '...........##bbrw#',
    '.........##brrrww#',
    '.......##bbrrrarwg#',
    '.....##bbrrraaarww#',
    '..###brrrraaaaarwg#',
    '##bbb#rraadddaarww#',
    'rrrra#raaaaaaaarwg#',
    'aaarra#rrrrraaarww#',
    'aa##aarbbrrrrrarwg#',
    '....#aaarrbrrrrww#',
    '.....##aaaarrrrwg#',
    '.......###aaarrw#',
    '.........####aa##',
    '...........#rra#',
    '...........#arra#',
    '...........#arrra#',
    '...........#aarra#',
    '...........#aarrr#',
    '...........#aarrrw#',
    '...........#araaww#',
    '...........#rrgw##',
    '...........#rw##',
    '...........#g#',
  ]);
}

function drawLegs(ctx, cx, pose) {
  const mode = pose.legs || 'stand';
  if (mode === 'tuck') {
    outlinedRect(ctx, cx - 8, 49, 4, 8, SKIN);
    outlinedRect(ctx, cx + 4, 49, 4, 8, SKIN);
    outlinedRect(ctx, cx - 10, 56, 7, 3, WHITE);
    outlinedRect(ctx, cx + 4, 56, 7, 3, WHITE);
    outlinedRect(ctx, cx - 11, 58, 8, 3, SHOE);
    outlinedRect(ctx, cx + 4, 58, 8, 3, SHOE);
    rect(ctx, cx - 10, 58, 6, 1, SHOE_LIGHT);
    rect(ctx, cx + 5, 58, 6, 1, SHOE_LIGHT);
    return;
  }
  if (mode === 'crouch' || mode === 'land') {
    const spread = mode === 'land' ? 7 : 5;
    outlinedRect(ctx, cx - spread - 2, 53, 4, 5, SKIN);
    outlinedRect(ctx, cx + spread - 2, 53, 4, 5, SKIN);
    rect(ctx, cx - spread - 2, 56, 4, 1, WHITE);
    rect(ctx, cx + spread - 2, 56, 4, 1, WHITE);
    outlinedRect(ctx, cx - spread - 4, 57, 7, 3, WHITE);
    outlinedRect(ctx, cx + spread - 3, 57, 7, 3, WHITE);
    outlinedRect(ctx, cx - spread - 5, 59, 9, 3, SHOE);
    outlinedRect(ctx, cx + spread - 4, 59, 9, 3, SHOE);
    rect(ctx, cx - spread - 4, 59, 7, 1, SHOE_LIGHT);
    rect(ctx, cx + spread - 3, 59, 7, 1, SHOE_LIGHT);
    return;
  }
  outlinedRect(ctx, cx - 5, 52, 4, 6, SKIN);
  outlinedRect(ctx, cx + 2, 52, 4, 6, SKIN);
  rect(ctx, cx - 5, 57, 4, 2, WHITE);
  rect(ctx, cx + 2, 57, 4, 2, WHITE);
  rect(ctx, cx - 5, 58, 4, 1, WHITE_SHADE);
  rect(ctx, cx + 2, 58, 4, 1, WHITE_SHADE);
  outlinedRect(ctx, cx - 8, 59, 7, 3, SHOE);
  outlinedRect(ctx, cx + 1, 59, 7, 3, SHOE);
  rect(ctx, cx - 7, 59, 5, 1, SHOE_LIGHT);
  rect(ctx, cx + 2, 59, 5, 1, SHOE_LIGHT);
}

function drawSkirt(ctx, cx, bodyY, pose) {
  const x=cx+Math.round(pose.lean*.5)+pose.skirtSway;
  const y=40+bodyY;
  for(let i=0;i<=14;i++){
    const w=7+Math.round((7+pose.skirtFlare*.57)*(i/14)**1.35);
    for(let j=-w;j<w;j++){
      const k=Math.abs(j+.5)/w;
      const fold=Math.floor(k*12)%5;
      const dy=i>8 ? Math.round(k*k*3) : 0;
      let color=fold===1?palette.a:fold===4?palette.b:palette.r;
      if(i===0 || i===11)color=palette.a;
      if(i===10)color=WHITE;
      if(i>=12)color=fold<2?palette.g:palette.w;
      if(i===14 || j===-w || j===w-1)color=INK;
      rect(ctx,x+j,y+i-dy,1,1,color);
    }
  }
}

function drawTorso(ctx, cx, bodyY, pose) {
  const x=cx+pose.lean;
  mirror(ctx,x,bodyY+31,[
    'ttt####',
    'sswwwwr#',
    'wwwwgrrb#',
    'wgggrrrr#',
    'ggrrrarr#',
    'rrbrrraa#',
    'rrbrrra#',
    'rrbrrra#',
    'aaaaaaa#',
    'rrrrrrb#',
    'aaaaaaa#',
  ]);
  outlinedTrapezoid(ctx,x,bodyY+35,bodyY+39,2,5,'#ffc334',ASCOT_DARK);
  rect(ctx,x-1,bodyY+34,2,2,ASCOT_LIGHT);
  rect(ctx,x-1,bodyY+36,1,3,'#ffeb81');
}

function drawSleeve(ctx,sx,sy,hx,hy,side) {
  const center=hx+side*2;
  line(ctx,sx,sy,center,hy,INK,5);
  line(ctx,sx,sy,center,hy,SKIN,3);
  for(let y=sy+2;y<=hy+7;y++){
    const t=(y-sy-2)/(hy+5-sy);
    const mid=Math.round(sx+(center-sx)*Math.min(1,t*1.8));
    const w=2+Math.floor(t*3);
    rect(ctx,mid-w-1,y,w*2+2,1,INK);
    if(y===hy+7)break;
    const red=y===sy+2 || y===hy+5;
    rect(ctx,mid-w,y,w*2,1,red?palette.r:palette.w);
    rect(ctx,mid-w,y,Math.ceil(w*.53),1,red?palette.a:palette.g);
  }
}

function drawBroom(ctx,pose){
  const [x,y]=pose.broom.grip;
  const [u,v]=pose.broom.head;
  const topX=x-(u-x)*.44, topY=y-(v-y)*.44;
  line(ctx,topX,topY,u,v,INK,3);
  line(ctx,topX,topY,u,v,BROOM_LIGHT);
  const end=Math.max(6,Math.min(58,u+Math.sign(u-x)*2));
  for(let i=0;i<7;i++){
    const mid=Math.round(u+(end-u)*i/6);
    const w=Math.min(5,2+Math.floor(i*.65));
    rect(ctx,mid-w-1,v-1+i,w*2+2,1,INK);
    if(i===6)break;
    for(let j=-w;j<w;j++){
      const straw=(j+i)%3===0?STRAW_SHADE:j<0?STRAW:STRAW_LIGHT;
      rect(ctx,mid+j,v-1+i,1,1,i<2?palette.a:straw);
    }
  }
}

function drawSleeves(ctx,cx,bodyY,pose){
  const x=cx+pose.lean, y=33+bodyY;
  const [gx,gy]=pose.broom.grip;
  const spread=pose.arms==='spread';
  const lx=x-(spread?15:10),ly=y+(spread?5:9);
  drawSleeve(ctx,x-7,y,lx,ly,-1);
  drawSleeve(ctx,x+7,y,gx,gy,1);
  drawBroom(ctx,pose);
  for(const [hx,hy] of [[gx,gy],[lx,ly]]){
    outlinedRect(ctx,hx-1,hy-1,3,3,SKIN);
    rect(ctx,hx-1,hy-1,2,1,SKIN_LIGHT);
    rect(ctx,hx,hy+1,2,1,SKIN_SHADE);
  }
}

function drawHead(ctx, cx, headY, pose) {
  const x=cx+pose.lean;
  mirror(ctx,x,headY-11,[
    '#####',
    'hhhhhh##',
    'hmmmmhhh##',
    'mmhhhhhhhd#',
    'hhhhhmmhhhd#',
    'hhmhmmllmhhd#',
    'hlmhhhmhmhhd#',
    'hhhhhdhhhhdhd#',
    'hhdhhhdhhhdhd#',
    'hhddhhdhthdhm#',
    'dhhtdhttshdhm#',
    'tdhstdsssdhhm#',
    'ssdsstsssdhhh#',
    'sstssssssdhhh#',
    'sssssssssdhhhd#',
    'sssssssssdhhhd#',
    'sssssssssdhhh#',
    'sssssssssdhhhd#',
    'ssssssss#dhhhd#',
    'sssssstt#d####',
    'sssstt##d#brrr#',
    'tttt##ddd#wwww#',
    '####.....#wwgg#',
    '.........#rrra#',
    '..........#hh#',
    '..........#hm#',
    '..........#hh#',
    '..........#dh#',
    '.........#hd#',
    '..........##',
  ]);
  mirror(ctx,x,headY-14+Math.sign(pose.bowDy),[
    '###',
    'bb#',
    'rr#',
    'aa#',
    '###',
  ]);
  mirror(ctx,x,headY,[
    '....ddd',
    '',
    ...(pose.blink ? ['','','...####d','.......#',''] :
      ['...#####','...#we#','..w#ee#w','..weoo#w','...ddd']),
    '......pp',
    '',
    'd',
  ]);
}

function poseForFrame(frame) {
  const base = {
    lean: 0,
    arms: 'hold',
    legs: 'stand',
    skirtFlare: 0,
    skirtSway: 0,
    bowDy: 0,
    hairSway: 0,
    headBob: 0,
  };
  const poses = {
    0: { ...base, bob: 0, lean: 0, broom: { grip: [43, 39], head: [50, 56] } },
    1: { ...base, bob: -1, lean: 0, bowDy: -1, hairSway: 1, broom: { grip: [43, 38], head: [50, 55] } },
    2: { ...base, bob: 0, lean: -1, hairSway: -1, broom: { grip: [42, 40], head: [55, 57] } },
    3: { ...base, bob: 1, lean: 1, bowDy: 1, hairSway: 1, broom: { grip: [39, 41], head: [32, 57] } },
    4: { ...base, bob: 1, crouch: 1, lean: 2, skirtSway: 1, bowDy: 1, hairSway: 1, broom: { grip: [35, 42], head: [12, 57] } },
    5: { ...base, bob: 0, lean: 0, bowDy: 0, broom: { grip: [39, 41], head: [22, 57] } },
    6: { ...base, bob: 0, lean: 0, bowDy: 1, broom: { grip: [44, 39], head: [51, 56] } },
    7: {
      ...base,
      legs: 'crouch',
      bob: 2,
      crouch: 2,
      bowDy: 2,
      hairSway: -1,
      skirtFlare: 2,
      broom: { grip: [40, 43], head: [48, 56] },
    },
    8: {
      ...base,
      legs: 'tuck',
      bob: -2,
      skirtFlare: 7,
      arms: 'spread',
      bowDy: -2,
      hairSway: 2,
      broom: { grip: [41, 40], head: [55, 50], spread: 5 },
    },
    9: {
      ...base,
      legs: 'tuck',
      bob: -1,
      skirtFlare: 9,
      arms: 'spread',
      bowDy: -1,
      hairSway: 2,
      broom: { grip: [40, 42], head: [56, 54], spread: 5 },
    },
    10: {
      ...base,
      legs: 'land',
      bob: 2,
      crouch: 3,
      skirtFlare: 4,
      bowDy: 3,
      broom: { grip: [41, 44], head: [52, 57] },
    },
    11: { ...base, bob: 0, lean: 1, blink: true, broom: { grip: [43, 39], head: [50, 56] } },
  };
  return poses[frame];
}

function drawFrame(ctx, frame) {
  const pose = poseForFrame(frame);
  const cx = 32;
  const bob = pose.bob || 0;
  const crouch = pose.crouch || 0;
  const bodyY = bob + crouch;
  const headY = 21 + bodyY;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CELL, CELL);

  drawBowLoops(ctx, cx, headY, pose);
  drawBackHair(ctx, cx, headY, pose);
  drawLegs(ctx, cx, pose);
  drawSkirt(ctx, cx, bodyY, pose);
  drawTorso(ctx, cx, bodyY, pose);
  drawSleeves(ctx, cx, bodyY, pose);
  drawHead(ctx, cx, headY, pose);

  ctx.restore();
}

export function makeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = CELL * COLS;
  canvas.height = CELL * ROWS;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < COLS * ROWS; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    ctx.save();
    ctx.translate(col * CELL, row * CELL);
    ctx.beginPath();
    ctx.rect(0, 0, CELL, CELL);
    ctx.clip();
    drawFrame(ctx, i);
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(1 / COLS, 1 / ROWS);
  texture.needsUpdate = true;
  return { canvas, texture };
}
