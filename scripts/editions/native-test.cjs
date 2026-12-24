// Test game mechanics independently of the archive controls and browser.
const assert = require('node:assert/strict');
const {createSession} = require('../../gamesDesktop/shellQuest/lib/commands');
const {GameEngine} = require('../../gamesDesktop/desktopSiege/lib/engine');
const {createSim} = require('../../gamesWeb/ecoArk/js/shared/sim');
const radio = require('../../gamesWeb/lastBroadcast/js/shared/engine');
const {SONGS} = require('../../gamesWeb/lastBroadcast/js/shared/data');
const unlit = require('../../gamesWeb/unlit/js/shared/engine');

const session = createSession({root: 'gamesDesktop/shellQuest'});
for (const cmd of ['mark home','cd public','mark 档案','cd','cd lib']) assert.equal(session.exec(cmd).code,0);
assert.equal(session.exec('jump 档案').cwd,'/public');
assert.equal(session.exec('jump home').cwd,'/');
assert.equal(session.exec('jump unknown').code,1);
assert.equal(createSession({root:'gamesDesktop/shellQuest'}).exec('jump home').code,1);

assert.equal(session.exec('cd public').code,0);
assert.equal(session.exec('note 现场证词').code,0);
assert.match(session.exec('note ?证词').output,/现场证词/);
assert.equal(session.exec('cd').code,0);
assert.equal(session.exec('note #1').cwd,'/public');
assert.equal(session.exec('note -1').code,0);
assert.equal(session.exec('note #1').code,1);

const river=createSim();
const {WATER,GRASS}=require('../../gamesWeb/ecoArk/js/shared/species').TERRAIN;
river.terrain.fill(GRASS??0);
river.terrain[0]=WATER;
for(let i=1;i<=19;i++)assert(river.dig(i,0,false));
assert.equal(river.supplied,18);
assert.equal(river.head[19],0);
assert(river.dig(4,0,true));
assert.equal(river.supplied,3);
assert.equal(river.channelCount,18);
assert(river.dig(4,0,false));
assert.equal(river.supplied,18);
river.nutrients[10]=.9;
assert(river.pump(10,0));
assert.equal(river.supplied,19);
assert.equal(river.head[10],18);
assert.equal(river.head[19],9);
assert(river.dig(5,0,true));
assert.equal(river.head[10],0,'断流时水车不能造水');
assert.equal(river.head[19],0);
assert(river.dig(5,0,false));
assert.equal(river.head[19],9);
assert(river.dig(10,0,true));
assert.equal(river.pumps[10],0);
assert(!river.pump(10,0));
assert(river.cistern(6,0));
assert(!river.pump(6,0));
for(let i=0;i<8;i++)river.step();
assert.equal(river.reserve[6],6);
assert(river.dig(3,0,true));
assert.equal(river.reserve[6],6,'editing a canal must not consume a month');
assert(river.pump(8,0));
for(let i=0;i<6;i++){
  river.step();
  assert.equal(river.head[6],9);
  assert.equal(river.head[8],7,'gravity supply must not restart pumps');
  assert.equal(river.reserve[6],5-i);
}
river.step();
assert.equal(river.head[6],0);
assert(river.dig(3,0,false));
river.step();
assert.equal(river.reserve[6],1);
assert(river.dig(6,0,true));
assert.equal(river.reserve[6]+river.cisterns[6],0);

const street=require('../../gamesWeb/neonVice/js/sim.js');
for(const fps of [30,60,120]){
  const car=street.createCar();
  car.vx=240;
  const drive={player:true,throttle:1,steer:1,handbrake:true};
  for(let j=0;j<fps*.4;j++)street.stepCar(car,drive,1/fps);
  assert(car.charge>.32 && !car.surge);
  const release={...drive,steer:0,handbrake:false};
  for(let j=0;j<fps*.35;j++)street.stepCar(car,release,1/fps);
  assert(car.surge>0 && !car.charge);
  street.cancelSlide(car);
  assert.equal(car.surge,0);
  car.charge=.8;car.exitWindow=.4;
  street.stepCar(car,{...release,throttle:-1},1/fps);
  assert(!car.charge && !car.surge);
}

const rush=new GameEngine({waves:[{enemies:[]}]});
const exe=rush.spawnEnemy({cls:'rusher',name:'test'});
exe.x=rush.player.x+108;exe.y=rush.player.y;
rush.tick(.02,{});
assert(exe.windup>0 && exe.lockX<0);
rush.tick(.02,{dash:true});
assert(!rush.enemies.includes(exe));
assert.equal(rush.player.resonance,1);

const {Network}=require('../../gamesWeb/synapse/js/shared/network');
const {Trainer}=require('../../gamesWeb/synapse/js/shared/trainer');
const {makeXor}=require('../../gamesWeb/synapse/js/shared/datasets');
for(const invalid of [-1,0,0.7,NaN,Infinity,'-3']){
  const model = new Trainer(new Network({layers:[2,4,1]}),{batchSize:invalid,epochs:invalid});
  assert.equal(model.opts.batchSize,1);
  model.prepare(makeXor());
  model.updateOpts({batchSize:invalid});
  assert.equal(model.opts.batchSize,1);
  assert(model.runEpoch());
  assert.equal(model.state.done,true);
  model.bestPoint = {};
  model.prepare(makeXor());
  assert.equal(model.bestPoint,null);
}
{
  const context = {};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../../gamesWeb/inkSaga/public/js/save.js'),'utf8'), context);
  const save = context.INK_SAVE;
  const state = save.defaultState();
  state.equipment.pen = {uid:31,slot:'pen'};
  state.inventory = Array.from({length:30},(_,uid)=>({uid,slot:'pen'}));
  save._inject(state);
  assert.equal(save.unequipItem('pen').ok,false);
  assert.equal(state.equipment.pen.uid,31);
  assert.equal(save.equipItem(2).ok,true);
  assert.equal(state.inventory.length,30);
  assert.equal(state.inventory.at(-1).uid,31);
  state.inventory.shift();
  assert(save.unequipItem('pen').ok);
  assert.equal(state.inventory.at(-1).uid,2);
}
const trial=new Trainer(new Network({layers:[2,4,1],seed:9}),{batchSize:1,seed:42});
trial.prepare(makeXor());
trial.runEpoch();
assert(trial.saveFork());
const baseline=[trial.runEpoch(),trial.runEpoch()];
assert(trial.restoreFork());
assert.deepEqual([trial.runEpoch(),trial.runEpoch()],baseline);
assert(trial.restoreFork());
trial.updateOpts({lr:.03});
assert.notEqual(trial.runEpoch().loss,baseline[0].loss);

const sim = createSim();
const idx = 20*sim.w+20;
const start = sim.nutrients[idx];
assert(sim.irrigateAt(20,20));
assert.equal(sim.wetUntil[idx],6);
assert(Math.abs(sim.nutrients[idx] - (start - .12)) < .00001);
assert(!sim.irrigateAt(20,20));
for (let i = 0; i < 6; i++) sim.step();
assert.equal(sim.month,6);
assert(sim.irrigateAt(20,20));
assert.equal(sim.wetUntil[idx],12);

const state = radio.createGame(1);
const song = SONGS.find(a=>SONGS.some(b=>a!==b && a.tags.some(t=>b.tags.includes(t))));
const second = SONGS.find(b=>b!==song && b.tags.some(t=>song.tags.includes(t)));
assert.equal(radio.transition(state,song),null);
radio.applyAction(state,{type:'song', songId:song.id});
assert.equal(radio.transition(state,song).delta,-2);
assert.equal(radio.transition(state,second).delta,2);
state.pendingRequest = {songId:song.id};
assert.equal(radio.transition(state,song),null);
state.pendingRequest = null;
radio.applyAction(state,{type:'silence'});
assert.equal(radio.transition(state,second),null);

const tx=radio.createGame(1);
const band=radio.coverage(tx).demand;
radio.applyAction(tx,{type:'song',songId:song.id,district:band});
assert.equal(radio.coverage(tx).charge,2);
assert.equal(radio.coverage(tx).chain,1);
assert(radio.applyAction(tx,{type:'song',songId:song.id,district:band}).error);
radio.applyAction(tx,{type:'silence'});
assert.equal(radio.coverage(tx).charge,5);
assert.equal(radio.coverage(tx).chain,0);
assert.deepEqual(radio.coverage(tx).follow,{band,left:1});
const missed=JSON.parse(JSON.stringify(tx));
radio.applyAction(missed,{type:'silence'});
assert(!radio.coverage(missed).follow);
radio.applyAction(tx,{type:'song',songId:song.id,district:band});
assert(!radio.coverage(tx).follow);
assert.equal(radio.coverage(tx).charge,3);

const nav = unlit.create();
const checkpoint = unlit.create();
checkpoint.loadChapter('ch0');
const snapshot = checkpoint.snapshot();
assert.equal(checkpoint.restore({...snapshot,inventory:{}}),false);
assert.equal(checkpoint.restore({...snapshot,px:9999}),false);
assert.equal(checkpoint.restore(snapshot),true);
nav.markHere();
assert.match(nav.returnBearing(),/已回到/);
nav.px -= 3;
assert.match(nav.returnBearing(),/正前方.*3.0/);
nav.facing = Math.PI/2;
assert.match(nav.returnBearing(),/左侧/);

assert.equal(session.exec('cd').code,0);
const initial=session.exec('compare package.json package.json');
assert.match(initial.output,/一致/);
assert.equal(session.exec('compare nowhere package.json').code,1);
const crossing=unlit.create();
crossing.loadChapter('ch0');
assert.equal(crossing.survey().length,5);
assert(crossing.survey().every(ray=>ray.distance>0&&ray.distance<=8));

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
{
  const sandbox=vm.createContext({INK_INPUT:{},INK_BRUSH:{},INK_RECOGNITION:{
    recognize:ch=>[{ch,score:.95}]
  }});
  for(const file of ['enemies','spells','battle']){
    const dir=path.join(__dirname,'../../gamesWeb/inkSaga/public/js/game');
    vm.runInContext(fs.readFileSync(path.join(dir,file+'.js'),'utf8'),sandbox);
  }
  const {Boss,BOSS_TEMPLATES}=sandbox.INK_ENEMIES;
  const {Battle}=sandbox.INK_BATTLE;
  for(const id of Object.keys(BOSS_TEMPLATES)){
    const b=new Boss(id,{});
    const battle=Object.assign(Object.create(Battle.prototype),{
      player:{combo:0,links:0,shield:0,hp:90,maxHp:100},power:1,critChance:0,
      fx:{addText(){},addFloat(){},ring(){}},stats:{charsUsed:{},written:0,perfects:0,maxCombo:0},
      boss:b,enemies:[b],elOf:{},_shake(){},threshold:.2,perfectTh:.7,state:'running'
    });
    battle._applyHit(b,b.needChars[1],.5,false);
    assert(b.guarded);
    battle._applyHit(b,b.needChars[0],.95,true);
    assert(!b.guarded && b.unguardT===8);
    battle.enemies.push(new Boss(id,{}));
    battle.dict=[{ch:'火'}];battle.elOf['火']='fire';battle.player.lastElement='wood';
    battle._resolveStroke('火');
    assert.equal(battle.player.links,1);
    assert.equal(battle.player.shield,5);
  }
}

// Exercise every original sprite pose, including the airborne frames without
// explicit lean offsets. A missing value otherwise silently drops canvas pixels.
{
  const source=fs.readFileSync(path.join(__dirname,'../../scenes3d/hakureiShrine/src/reimuArt.js'),'utf8')
    .replace(/^import .*$/m,'').replace(/^export /gm,'');
  const draw=vm.runInNewContext(source+'\n;drawFrame');
  for(let i=0;i<12;i++){
    const pixels=new Map();
    const canvas={
      clearRect(){}, save(){}, restore(){},
      fillRect(x,y,w,h){
        assert([x,y,w,h].every(Number.isInteger),'invalid pixel grid in frame '+i);
        for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)pixels.set(v*64+u,this.fillStyle);
      }
    };
    draw(canvas,i);
    assert(pixels.size>960,'incomplete pose '+i);
    assert([...pixels].some(([p,c])=>p<20*64 && p%64<23 && c==='#ce2038'));
    assert([...pixels].some(([p,c])=>p<20*64 && p%64>41 && c==='#ce2038'));
  }
}
const tokyo=fs.readFileSync(path.join(__dirname,'../../scenes3d/tokyoCelCity/index.html'),'utf8');
const update=tokyo.match(/function updateTrain\(dt\) \{[\s\S]+?\n\}/)[0];
for(const dt of [1/60,.06,.25]){
  const position={x:0};
  const train={x:209,speed:Math.sqrt(186),cars:[{home:0,door:{position},sign:1}],group:{position:{set(){}}}};
  const step=vm.runInNewContext(update+';updateTrain',{TRAIN:train,MONO:{stationX:240,y:12.4,z:0}});
  let opened=false;
  for(let i=0;i<14/dt;i++){
    step(dt);
    if(position.x>0){
      assert.equal(train.x,240);
      assert.equal(train.speed,0);
    }
    if(position.x>.95)opened=true;
  }
  assert(opened);
  assert(train.x>240);
  assert.equal(position.x,0);
}

const game = new GameEngine({waves:[{enemies:[]}]});
const x = game.player.x;
game.bossProjectiles.push({x:x+45,y:game.player.y,vx:-220,vy:0,r:9,life:3});
game.tick(.02,{dash:true});
assert(game.bullets.some(b=>b.returned&&b.vx>0));
assert.equal(game.bossProjectiles.length,0);
assert.equal(game.player.dashCd,1.2);
assert.equal(game.player.x,x+108);
assert(game.player.invuln>0);
game.tick(.02,{dash:false});
game.tick(.02,{dash:true});
assert.equal(game.player.x,x+108);
assert(game.player.dashCd>0);
game.tick(.02,{dash:false});
game.player.dashCd=0;
for(const offset of [40,80]){
  game.bossProjectiles.push({x:game.player.x+offset,y:game.player.y,vx:-100,vy:0,r:9,life:2});
}
game.tick(.02,{dash:true});
assert.equal(game.player.resonance,0);
assert.equal(game.bullets.filter(b=>b.pulse).length,16);
assert(game.power.pierce>3);
const { AudioLab } = require('../../gamesWeb/soundArchaeology/js/audio-lab');
const lab = Object.create(AudioLab.prototype);
Object.assign(lab, { speed: 1, frac: 0, buffer: {duration:10}, ctx: {
  currentTime: 0,
  createBufferSource() {
    return {playbackRate:{},connect(){},start(t,x){this.offset=x;},stop(){}};
  }
}});
lab.play();
lab.setRange(.2,.5);
assert.equal(lab.src.offset,2);
assert.equal(lab.src.loopEnd,5);
lab.ctx.currentTime=7;
lab.pause();
assert(Math.abs(lab.getFrac()-.3)<.00001);
lab.play();
lab.setRange();
assert.equal(lab.src.loop,false);
console.log('OK  training checkpoints, notes, canals, irrigation, relays, tracks, navigation, counter-dash, A-B loop');
