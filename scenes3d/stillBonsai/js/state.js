'use strict';
function bonsaiState(total,stored){
 let season=2,glaze=0,cut=0;
 const before=[],after=[],valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
 if(stored&&typeof stored==='object'){
  if(valid(stored.season,4))season=stored.season;
  if(valid(stored.glaze,4))glaze=stored.glaze;
  if(valid(stored.cut,1<<total))cut=stored.cut
 }
 function change(value){
  if(cut===value)return;
  before.push(cut);if(before.length>80)before.shift();
  cut=value;after.length=0
 }
 return {
  get season(){return season},get glaze(){return glaze},get cut(){return cut},
  get canUndo(){return !!before.length},get canRedo(){return !!after.length},
  seasonTo(i){if(valid(i,4))season=i},
  glazeTo(i){if(valid(i,4))glaze=i},
  has(i){return valid(i,total)&&!(cut&1<<i)},
  prune(i){if(this.has(i))change(cut|1<<i)},
  reset(){change(0)},
  undo(){if(before.length){after.push(cut);cut=before.pop()}},
  redo(){if(after.length){before.push(cut);cut=after.pop()}},
  snapshot(){return {season,glaze,cut}}
 }
}
if(typeof module!=='undefined')module.exports=bonsaiState;
