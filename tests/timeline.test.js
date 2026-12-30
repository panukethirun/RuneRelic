import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,move,cast,choosePerk,findMove,collapse} from '../www/engine.js';
import {fallDistances,beforeCounter,counterText,cascadePace} from '../www/timeline.js';
function random(seed=12345){return()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
test('fall distances point every surviving rune back to where collapse took it from',()=>{
  const rng=random();
  for(let n=0;n<200;n++){
    const removed=[...Array(36).keys()].filter(()=>rng()<.25);
    const ids=Array.from({length:36},(_,i)=>100+i); // unique, so a wrong source cannot pass
    const after=collapse(ids,removed,rng), fell=fallDistances(removed);
    after.forEach((value,cell)=>{
      if(value>=100)assert.equal(value,ids[cell-fell[cell]*6]);
      else assert.ok(Math.floor(cell/6)-fell[cell]<0,'new runes start above the board');
    });
  }
});
test('player half plus enemy half equals the engine result for whole runs',()=>{
  let counters=0,losses=0,wins=0;
  for(let seed=1;seed<=300;seed++){
    const rng=random(seed*7919);let g=createGame(rng);
    while(g.phase==='play'||g.phase==='reward'){
      if(g.phase==='reward'){g=choosePerk(g,g.choices[0],rng);continue;}
      const r=g.energy>=12?cast(g,rng):move(g,...findMove(g.board),rng);
      const mid=beforeCounter(g,r);
      assert.equal(mid.phase,'play');assert.equal(mid.enemyHP,r.game.enemyHP);
      if(r.counter){
        counters++;
        assert.ok(mid.hp>=g.hp&&mid.shield>=g.shield);
        assert.equal(mid.shield-r.counter.absorbed,r.game.shield);
        assert.equal(Math.max(0,mid.hp-(r.counter.attack-r.counter.absorbed)),r.game.hp);
        assert.equal(mid.stageTurn+1,r.game.stageTurn);
      }else assert.equal(mid.hp,r.game.hp);
      g=r.game;
    }
    if(g.phase==='lost')losses++;else wins++;
  }
  assert.ok(counters>1000&&losses>0&&wins>0,'the runs must cover hits, losses and wins');
});
test('counter text separates blocked and taken damage',()=>{
  assert.equal(counterText(null),'');
  assert.equal(counterText({attack:9,absorbed:0}),'โดน 9');
  assert.equal(counterText({attack:9,absorbed:4}),'โดน 5 (โล่กัน 4)');
  assert.equal(counterText({attack:9,absorbed:9}),'โล่กันหมด 9');
});
test('cascade pace speeds up but never drops below its floor',()=>{
  assert.equal(cascadePace(0),1);assert.ok(cascadePace(2)<cascadePace(1));assert.equal(cascadePace(30),.6);
});
