import { SIZE,RUNES,ENEMIES,PERKS,createGame,move,cast,choosePerk,findMove,adjacent,enemyIntent } from './engine.js';
import { TIMING,cascadePace,fallDistances,beforeCounter,counterText } from './timeline.js';
const $=id=>document.getElementById(id);
let g=createGame(),selected=null,busy=false,hinted=[],start=null,suppressUntil=0;
let record=0;try{record=Number(localStorage.getItem('runeRelicBest')||0)||0;}catch{}
const tiles=[];
for(let i=0;i<SIZE*SIZE;i++){
  const b=document.createElement('button');b.type='button';b.className='tile';b.dataset.index=i;b.innerHTML='<span></span>';
  b.addEventListener('click',()=>{if(Date.now()>suppressUntil)select(i);});
  tiles.push(b);$('board').append(b);
}
RUNES.forEach(r=>{const item=document.createElement('div');const icon=document.createElement('span');icon.textContent=r.glyph;icon.style.color=r.color;item.append(icon,document.createTextNode(r.role));$('legend').append(item);});
function board(values=g.board){
  tiles.forEach((tile,i)=>{
    const rune=RUNES[values[i]];
    tile.dataset.rune=rune.id;tile.firstChild.textContent=rune.glyph;
    tile.setAttribute('aria-label',rune.name+' แถว '+(Math.floor(i/SIZE)+1)+' คอลัมน์ '+(i%SIZE+1));
    tile.setAttribute('aria-pressed',String(selected===i));
    tile.classList.toggle('selected',selected===i);tile.classList.toggle('hinted',hinted.includes(i));tile.disabled=busy||g.phase!=='play';
  });
}
function setMeter(prefix,current,max){
  $(prefix+'-fill').style.width=(current/max*100)+'%';$(prefix+'-meter').setAttribute('aria-valuemax',max);$(prefix+'-meter').setAttribute('aria-valuenow',current);
}
// Draws one snapshot of the game. During a turn that is a half-way view, not g.
function render(v=g){
  const enemy=ENEMIES[v.stage];
  $('chapter').textContent='บทที่ '+(v.stage+1)+' / '+ENEMIES.length;
  $('arena-art').dataset.stage=$('enemy-cutout').dataset.stage=String(v.stage);
  $('game').dataset.stage=String(v.stage);
  $('game').classList.toggle('enemy-down',v.enemyHP===0);$('game').classList.toggle('hero-down',v.hp===0);
  $('stage-progress').replaceChildren(...ENEMIES.map((_,i)=>{const dot=document.createElement('i');dot.className=i<=v.stage?'active':'';return dot;}));
  $('enemy-icon').textContent=enemy.icon;$('enemy-name').textContent=enemy.name;$('enemy-sub').textContent=enemy.thai;$('region').textContent=enemy.region;
  $('intent').textContent='⚔ '+enemyIntent(v)+' โจมตีถัดไป';
  $('enemy-count').textContent=v.enemyHP+' / '+enemy.hp;
  setMeter('enemy',v.enemyHP,enemy.hp);
  $('player-health').textContent=v.hp+' / '+v.maxHP;setMeter('player',v.hp,v.maxHP);$('shield').textContent=v.shield;
  $('message').textContent=v.message;$('turn').textContent='รอบ '+v.turn;
  if(v.bestCombo>record){record=v.bestCombo;try{localStorage.setItem('runeRelicBest',String(record));}catch{}}
  $('best').textContent='คอมโบสูงสุด '+record;$('energy').textContent=v.energy+' / 12';$('energy-fill').style.width=(v.energy/12*100)+'%';
  $('spell').disabled=busy||v.energy<12||v.phase!=='play';$('hint').disabled=busy||v.phase!=='play';$('reset').disabled=busy;
  board(v.board);showOverlay(v);
}
function showOverlay(v){
  const show=v.phase!=='play';$('overlay').hidden=!show;
  if(!show)return;
  $('choices').replaceChildren();$('restart').hidden=v.phase==='reward';
  if(v.phase==='reward'){
    $('overlay-icon').textContent='✦';$('overlay-title').textContent='เลือกพร';$('overlay-text').textContent='ผู้พิทักษ์พ่ายแพ้ · เตรียมพร้อมสำหรับด่านถัดไป';
    v.choices.forEach(id=>{
      const p=PERKS.find(x=>x.id===id),b=document.createElement('button'),title=document.createElement('strong'),desc=document.createElement('small');
      b.className='choice';title.textContent=p.title;desc.textContent=p.desc;b.append(title,desc);b.addEventListener('click',()=>{g=choosePerk(g,id);render()});$('choices').append(b);
    });
  }else{
    $('overlay-icon').textContent=v.phase==='won'?'♛':'✧';$('overlay-title').textContent=v.phase==='won'?'พิชิตปราสาทสำเร็จ!':'จบการผจญภัย';
    $('overlay-text').textContent='ผ่าน '+(v.phase==='won'?3:v.stage)+' / 3 บท · '+v.turn+' รอบ · คอมโบสูงสุด '+v.bestCombo;
  }
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
// --- Turn playback -------------------------------------------------------------
// Steps wait on timers, never on animation events, so a dropped frame or a skipped
// animation cannot leave the board locked.
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let running=[];
function play(el,frames,options){
  if(calm.matches||!el||!el.animate)return;
  running.push(el.animate(frames,{easing:'ease-out',...options}));
}
function stopAnimations(){running.forEach(a=>a.cancel());running=[];}
function float(layer,kind,text){
  const n=document.createElement('b');n.className='float '+kind;n.textContent=text;
  $(layer).append(n);setTimeout(()=>n.remove(),950);
}
function pulse(el){play(el,[{transform:'scale(1)'},{transform:'scale(1.18)',filter:'brightness(1.25)'},{transform:'scale(1)'}],{duration:260});}
function orb(from,to,color,{duration=TIMING.orb,size=14}={}){
  if(calm.matches)return;
  const home=$('game').getBoundingClientRect(),a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
  const x=a.left+a.width/2-home.left,y=a.top+a.height/2-home.top;
  const dx=b.left+b.width/2-home.left-x,dy=b.top+b.height/2-home.top-y;
  const n=document.createElement('i');n.className='orb';
  n.style.cssText='left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+size+'px;--orb:'+color;
  $('game').append(n);
  n.animate([
    {transform:'translate(-50%,-50%) scale(.5)',opacity:.4},
    {transform:'translate(-50%,-50%) scale(1.25)',opacity:1,offset:.25},
    {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.7)',opacity:.9}
  ],{duration,easing:'cubic-bezier(.5,0,.8,.6)',fill:'forwards'});
  setTimeout(()=>n.remove(),duration);
}
// Where each element's power goes, in RUNES order.
const orbTargets=[$('arena-art'),$('player-meter'),$('shield').parentElement,$('energy'),$('arena-art')];
function slide(a,b,duration,back=false){
  const dx=tiles[b].offsetLeft-tiles[a].offsetLeft,dy=tiles[b].offsetTop-tiles[a].offsetTop;
  const go=(tile,x,y,z)=>{
    const there={transform:'translate('+x+'px,'+y+'px)',zIndex:z},home={transform:'none',zIndex:z};
    play(tile,back?[home,{...there,transform:'translate('+x*.45+'px,'+y*.45+'px)'},home]:[home,there],{duration,easing:'ease-in-out',fill:'forwards'});
  };
  go(tiles[a],dx,dy,2);go(tiles[b],-dx,-dy,1);
}
async function playCascades(frames){
  for(let n=0;n<frames.length;n++){
    const frame=frames[n],pace=cascadePace(n);
    stopAnimations();board(frame.before);
    if(n)float('battle-fx','combo-float','COMBO ×'+(n+1));
    frame.removed.forEach(i=>{
      const type=frame.before[i];
      play(tiles[i],[{transform:'scale(1)',opacity:1},{transform:'scale(1.15)',opacity:1,filter:'brightness(1.45)',offset:.4},{transform:'scale(.2) rotate(14deg)',opacity:0,filter:'brightness(1.8)'}],{duration:TIMING.clear*pace,fill:'forwards'});
      orb(tiles[i],orbTargets[type],RUNES[type].color);
    });
    await pause(TIMING.clear*pace);
    stopAnimations();board(frame.after);
    const fell=fallDistances(frame.removed),step=tiles[SIZE].offsetTop-tiles[0].offsetTop;
    const time=rows=>(TIMING.fallBase+TIMING.fallPerRow*rows)*pace;
    fell.forEach((rows,i)=>{
      if(rows)play(tiles[i],[{transform:'translateY('+-rows*step+'px)',easing:'cubic-bezier(.45,0,.9,.7)'},{transform:'translateY(0)',offset:.78},{transform:'translateY(-4%)',offset:.89},{transform:'translateY(0)'}],{duration:time(rows)});
    });
    await pause(time(Math.max(...fell))+TIMING.settle*pace);
  }
}
async function playShuffle(next){
  $('message').textContent='ไม่มีท่าให้เล่น · สับกระดานใหม่';
  tiles.forEach(t=>play(t,[{transform:'scale(1)'},{transform:'scale(0) rotate(-20deg)'}],{duration:TIMING.shuffle,fill:'forwards'}));
  await pause(TIMING.shuffle);
  stopAnimations();board(next);
  tiles.forEach(t=>play(t,[{transform:'scale(0) rotate(20deg)'},{transform:'scale(1)'}],{duration:TIMING.shuffle}));
  await pause(TIMING.shuffle);
}
async function playPlayerHalf(prev,view,result){
  render(view);
  if(result.damage){
    float('battle-fx','damage-float','−'+result.damage);
    [$('enemy-cutout'),$('enemy-icon')].forEach(el=>play(el,[{transform:'translate(0,0)',filter:'brightness(1)'},{transform:'translate(7px,-3px) scale(.97)',filter:'brightness(1.8)'},{transform:'translate(-5px,0)',filter:'brightness(1.2)'},{transform:'translate(0,0)',filter:'brightness(1)'}],{duration:TIMING.impact,composite:'add'}));
  }
  if(result.heal){float('player-fx','heal-float','+'+result.heal+' HP');pulse($('player-meter'));}
  if(view.shield>prev.shield)pulse($('shield').parentElement);
  if(view.energy>prev.energy)pulse($('energy'));
  await pause(view.enemyHP===0?TIMING.defeat:TIMING.impact);
}
const strikeColors=['#7fbf4d','#ff7a3d','#9a63e0'];
async function playEnemyHalf(view,result){
  const {attack,absorbed}=result.counter,taken=attack-absorbed,enemy=ENEMIES[view.stage];
  const bodies=[$('enemy-cutout'),$('enemy-icon')];
  $('game').classList.add('enemy-turn','striking');
  $('message').textContent=enemy.thai+' โจมตี '+attack+'!';
  bodies.forEach(el=>play(el,[{transform:'scale(1)'},{transform:'translateY(-5px) scale(.96)'}],{duration:TIMING.windup,fill:'forwards'}));
  await pause(TIMING.windup);
  bodies.forEach(el=>play(el,[{transform:'translateY(-5px) scale(.96)'},{transform:'translateY(12px) scale(1.2)',offset:.35},{transform:'scale(1)'}],{duration:TIMING.strike+TIMING.recoil,fill:'forwards'}));
  orb($('arena-art'),$('player-panel'),strikeColors[view.stage],{duration:TIMING.strike,size:30});
  await pause(TIMING.strike);
  $('game').classList.remove('striking'); // the badge now shows the next attack, so stop alarming
  render({...result.game,phase:'play',message:counterText(result.counter)});
  if(absorbed){float('player-fx','block-float','⬡ กัน '+absorbed);pulse($('shield').parentElement);}
  if(taken)float('player-fx','hurt-float','−'+taken);
  const push=taken?7:3;
  play($('player-panel'),[0,-push,push,-push*.6,push*.4,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:TIMING.recoil});
  play($('player-flash'),[{opacity:.75},{opacity:0}],{duration:TIMING.recoil});
  $('player-flash').dataset.kind=taken?'hurt':'block';
  await pause(result.game.phase==='lost'?TIMING.recoil+TIMING.defeat:TIMING.recoil);
}
// Plays an already resolved turn, then commits it. The finally block always unlocks input.
async function playTurn(result,intro){
  const prev=g;
  let next=result.game;
  if(result.counter&&next.phase==='play')next={...next,message:next.message+' · '+counterText(result.counter)};
  busy=true;selected=null;hinted=[];render();
  try{
    await intro();
    const view=beforeCounter(prev,result);
    await playPlayerHalf(prev,view,result);
    if(result.counter)await playEnemyHalf(view,result);
  }finally{
    stopAnimations();$('game').classList.remove('enemy-turn','striking');
    g=next;busy=false;render();
  }
}
async function attempt(a,b){
  if(busy||g.phase!=='play')return;
  const result=move(g,a,b);
  if(result.ok)return playTurn(result,async()=>{
    slide(a,b,TIMING.swap);await pause(TIMING.swap);
    await playCascades(result.frames);
    if(result.shuffled)await playShuffle(result.game.board);
  });
  busy=true;selected=null;hinted=[];render();
  slide(a,b,TIMING.reject*2,true);await pause(TIMING.reject*2);
  stopAnimations();busy=false;
  g={...g,message:result.reason==='no_match'?'สลับให้เกิดรูนเหมือนกันอย่างน้อย 3 ชิ้น':'เลือกช่องที่ติดกัน'};render();
}
function burst(){
  if(busy)return;
  const result=cast(g);if(!result.ok)return;
  void playTurn(result,async()=>{
    for(let n=0;n<3;n++)setTimeout(()=>orb($('spell'),$('arena-art'),'#b77cf5',{size:26}),n*60);
    await pause(TIMING.orb+120);
  });
}
function select(i){
  if(busy||g.phase!=='play')return;
  hinted=[];
  if(selected===i){selected=null;board();return;}
  if(selected!==null&&adjacent(selected,i)){void attempt(selected,i);return;}
  selected=i;board();
}
$('board').addEventListener('pointerdown',e=>{
  if(e.button!==0||busy||g.phase!=='play')return;
  const tile=e.target.closest('.tile');if(!tile)return;
  start={i:Number(tile.dataset.index),x:e.clientX,y:e.clientY,id:e.pointerId};
});
$('board').addEventListener('pointerup',e=>{
  if(!start||e.pointerId!==start.id)return;
  const origin=start;start=null;
  const dx=e.clientX-origin.x,dy=e.clientY-origin.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<15)return;
  const target=Math.abs(dx)>Math.abs(dy)?origin.i+Math.sign(dx):origin.i+SIZE*Math.sign(dy);
  suppressUntil=Date.now()+350;
  if(adjacent(origin.i,target))void attempt(origin.i,target);
});
$('board').addEventListener('pointercancel',()=>{start=null});
$('hint').addEventListener('click',()=>{if(busy)return;hinted=findMove(g.board)||[];selected=null;board()});
$('spell').addEventListener('click',burst);
function reset(){g=createGame();selected=null;hinted=[];busy=false;render()}
$('reset').addEventListener('click',()=>{if(!busy&&confirm('เริ่มการผจญภัยใหม่หรือไม่?'))reset()});
$('restart').addEventListener('click',reset);
render();
const atlasSource='assets/cute-fantasy-atlas.png';
const atlas=new Image();
atlas.onload=()=>{const hero=new Image();hero.src=atlasSource;$('arena-art').append(atlas);$('enemy-cutout').append(atlas.cloneNode());document.querySelector('.hero-art').append(hero);$('game').classList.add('has-art');};
atlas.src=atlasSource;
