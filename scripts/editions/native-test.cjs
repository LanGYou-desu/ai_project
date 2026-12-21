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
const {Network}=require('../../gamesWeb/synapse/js/shared/network');
const {Trainer}=require('../../gamesWeb/synapse/js/shared/trainer');
const {makeXor}=require('../../gamesWeb/synapse/js/shared/datasets');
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

const nav = unlit.create();
nav.markHere();
assert.match(nav.returnBearing(),/已回到/);
nav.px -= 3;
assert.match(nav.returnBearing(),/正前方.*3.0/);
nav.facing = Math.PI/2;
assert.match(nav.returnBearing(),/左侧/);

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
