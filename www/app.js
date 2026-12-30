import { SIZE,RUNES,ENEMIES,PERKS,createGame,move,cast,choosePerk,findMove,adjacent,enemyIntent } from './engine.js';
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
function board(values=g.board,clearing=[]){
  tiles.forEach((tile,i)=>{
    const rune=RUNES[values[i]];
    tile.dataset.rune=rune.id;tile.firstChild.textContent=rune.glyph;
    tile.setAttribute('aria-label',rune.name+' แถว '+(Math.floor(i/SIZE)+1)+' คอลัมน์ '+(i%SIZE+1));
    tile.setAttribute('aria-pressed',String(selected===i));
    tile.classList.toggle('selected',selected===i);tile.classList.toggle('hinted',hinted.includes(i));tile.classList.toggle('clearing',clearing.includes(i));tile.disabled=busy||g.phase!=='play';
  });
}
function setMeter(prefix,current,max){
  $(prefix+'-fill').style.width=(current/max*100)+'%';$(prefix+'-meter').setAttribute('aria-valuemax',max);$(prefix+'-meter').setAttribute('aria-valuenow',current);
}
function render(){
  const enemy=ENEMIES[g.stage];
  $('chapter').textContent='บทที่ '+(g.stage+1)+' / '+ENEMIES.length;
  $('arena-art').dataset.stage=String(g.stage);
  $('game').dataset.stage=String(g.stage);
  $('stage-progress').replaceChildren(...ENEMIES.map((_,i)=>{const dot=document.createElement('i');dot.className=i<=g.stage?'active':'';return dot;}));
  $('enemy-icon').textContent=enemy.icon;$('enemy-name').textContent=enemy.name;$('enemy-sub').textContent=enemy.thai;$('region').textContent=enemy.region;
  $('intent').textContent='⚔ '+enemyIntent(g)+' โจมตีถัดไป';
  $('enemy-count').textContent=g.enemyHP+' / '+enemy.hp;
  setMeter('enemy',g.enemyHP,enemy.hp);
  $('player-health').textContent=g.hp+' / '+g.maxHP;setMeter('player',g.hp,g.maxHP);$('shield').textContent=g.shield;
  $('message').textContent=g.message;$('turn').textContent='รอบ '+g.turn;
  if(g.bestCombo>record){record=g.bestCombo;try{localStorage.setItem('runeRelicBest',String(record));}catch{}}
  $('best').textContent='คอมโบสูงสุด '+record;$('energy').textContent=g.energy+' / 12';$('energy-fill').style.width=(g.energy/12*100)+'%';
  $('spell').disabled=busy||g.energy<12||g.phase!=='play';$('hint').disabled=busy||g.phase!=='play';$('reset').disabled=busy;
  board();showOverlay();
}
function showOverlay(){
  const show=g.phase!=='play';$('overlay').hidden=!show;
  if(!show)return;
  $('choices').replaceChildren();$('restart').hidden=g.phase==='reward';
  if(g.phase==='reward'){
    $('overlay-icon').textContent='✦';$('overlay-title').textContent='เลือกพร';$('overlay-text').textContent='ผู้พิทักษ์พ่ายแพ้ · เตรียมพร้อมสำหรับด่านถัดไป';
    g.choices.forEach(id=>{
      const p=PERKS.find(x=>x.id===id),b=document.createElement('button'),title=document.createElement('strong'),desc=document.createElement('small');
      b.className='choice';title.textContent=p.title;desc.textContent=p.desc;b.append(title,desc);b.addEventListener('click',()=>{g=choosePerk(g,id);render()});$('choices').append(b);
    });
  }else{
    $('overlay-icon').textContent=g.phase==='won'?'♛':'✧';$('overlay-title').textContent=g.phase==='won'?'พิชิตปราสาทสำเร็จ!':'จบการผจญภัย';
    $('overlay-text').textContent='ผ่าน '+(g.phase==='won'?3:g.stage)+' / 3 บท · '+g.turn+' รอบ · คอมโบสูงสุด '+g.bestCombo;
  }
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function battleEffect(result){
  const fx=$('battle-fx');
  fx.replaceChildren();
  if(result.damage){const n=document.createElement('b');n.className='damage-float';n.textContent='−'+result.damage;fx.append(n);}
  if(result.combo>1){const n=document.createElement('span');n.className='combo-float';n.textContent='COMBO ×'+result.combo;fx.append(n);}
  if(result.heal){const n=document.createElement('b');n.className='heal-float';n.textContent='+'+result.heal+' HP';fx.append(n);}
  if(!result.damage&&!result.heal&&!result.combo)return;
  fx.classList.remove('show'); void fx.offsetWidth; fx.classList.add('show');
}
async function attempt(a,b){
  if(busy||g.phase!=='play')return;
  selected=null;hinted=[];
  const result=move(g,a,b);
  if(!result.ok){g={...g,message:result.reason==='no_match'?'สลับให้เกิดรูนเหมือนกันอย่างน้อย 3 ชิ้น':'เลือกช่องที่ติดกัน'};render();return;}
  busy=true;render();
  for(const frame of result.frames.slice(0,6)){
    board(frame.before);await pause(100);board(frame.before,frame.removed);await pause(150);board(frame.after);await pause(100);
  }
  g=result.game;busy=false;render();battleEffect(result);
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
$('spell').addEventListener('click',()=>{if(busy)return;const r=cast(g);if(r.ok){g=r.game;selected=null;hinted=[];render();battleEffect(r)}});
function reset(){g=createGame();selected=null;hinted=[];busy=false;render()}
$('reset').addEventListener('click',()=>{if(!busy&&confirm('เริ่มการผจญภัยใหม่หรือไม่?'))reset()});
$('restart').addEventListener('click',reset);
render();
const atlasSource='assets/cute-fantasy-atlas.png';
const atlas=new Image();
atlas.onload=()=>{const hero=new Image();hero.src=atlasSource;$('arena-art').append(atlas);document.querySelector('.hero-art').append(hero);$('game').classList.add('has-art');};
atlas.src=atlasSource;
