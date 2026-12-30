import test from 'node:test';
import assert from 'node:assert/strict';
import {newBoard,matches,findMove,move,createGame,adjacent,cast,choosePerk,ENEMIES,collapse} from '../www/engine.js';
function random(seed=12345){return()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
test('200 starting boards have no matches and at least one legal move',()=>{
  const rng=random();
  for(let i=0;i<200;i++){const b=newBoard(rng);assert.equal(b.length,36);assert.deepEqual(matches(b),[]);assert.ok(findMove(b));assert.ok(b.every(x=>x>=0&&x<5))}
});
test('adjacency never wraps between rows',()=>{assert.equal(adjacent(5,6),false);assert.equal(adjacent(4,5),true);assert.equal(adjacent(4,10),true);assert.equal(adjacent(-1,0),false)});
test('match detection counts intersecting cells once',()=>{const b=Array(36).fill(-1);[7,8,9,2,14].forEach(i=>b[i]=3);assert.deepEqual(matches(b),[2,7,8,9,14])});
test('gravity preserves surviving pieces in order',()=>{const b=Array.from({length:36},(_,i)=>i%5);const out=collapse(b,[30,18],()=>0);assert.deepEqual([0,6,12,18,24,30].map(i=>out[i]),[0,0,b[0],b[6],b[12],b[24]])});
test('invalid move does not consume turns or HP',()=>{const g=createGame(random());const before=structuredClone(g);const r=move(g,0,35);assert.equal(r.ok,false);assert.deepEqual(g,before)});
test('successful swaps resolve cascades and retain valid stats',()=>{const rng=random();let g=createGame(rng);for(let i=0;i<100&&g.phase==='play';i++){const r=move(g,...findMove(g.board),rng);assert.ok(r.ok);assert.equal(r.game.turn,g.turn+1);assert.ok(r.game.hp>=0&&r.game.hp<=r.game.maxHP);assert.ok(r.game.energy>=0&&r.game.energy<=12);assert.deepEqual(matches(r.game.board),[]);assert.ok(findMove(r.game.board));g=r.game}});
test('spell victory does not counterattack and permits stage perk',()=>{const rng=random();const g=createGame(rng);g.enemyHP=1;g.energy=12;const r=cast(g,rng);assert.equal(r.game.phase,'reward');assert.equal(r.game.hp,g.hp);assert.equal(r.game.choices.length,3);const next=choosePerk(r.game,r.game.choices[0],rng);assert.equal(next.stage,1);assert.equal(next.enemyHP,ENEMIES[1].hp);assert.equal(next.phase,'play');assert.equal(next.perks.length,1)});
test('final boss victory ends run and no energy rejects spell',()=>{let g=createGame(random());assert.equal(cast(g).ok,false);g={...g,stage:2,energy:12,enemyHP:1};assert.equal(cast(g).game.phase,'won')});
test('enemy counter consumes shield and can defeat player',()=>{const g={...createGame(random()),hp:1,shield:0,energy:12};const r=cast(g,random());assert.equal(r.game.phase,'lost');assert.equal(r.game.hp,0)});
